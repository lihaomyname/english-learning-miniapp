const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;

const DEFAULT_CONFIG = {
  globalMonthlyWarningLimit: 1200000,
  globalMonthlyHardLimit: 1500000,
  translationEnabled: true,
  maintenanceMode: false
};

function pad(value) {
  return String(value).padStart(2, '0');
}

function monthKey(date = new Date()) {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
}

async function getUser(openid) {
  const result = await db.collection('users').where({ openid }).limit(1).get();
  return result.data[0] || null;
}

async function getConfig() {
  const doc = await db.collection('app_config').doc('global').get().catch(() => null);
  return { ...DEFAULT_CONFIG, ...(doc && doc.data ? doc.data : {}) };
}

exports.main = async () => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return { ok: false, code: 'UNAUTHENTICATED', message: '请先登录' };

  const user = await getUser(OPENID);
  if (!user) return { ok: false, code: 'USER_NOT_FOUND', message: '请重新登录' };

  const config = await getConfig();
  const recent = await db
    .collection('sentence_cards')
    .where({ userId: user._id })
    .orderBy('updatedAt', 'desc')
    .limit(5)
    .get();

  const review = await db
    .collection('sentence_cards')
    .where({
      userId: user._id,
      masteryStatus: _.neq('remembered')
    })
    .orderBy('updatedAt', 'asc')
    .limit(20)
    .get();

  const usage = await db.collection('usage_counters').where({
    scope: 'global',
    periodType: 'month',
    periodKey: monthKey()
  }).limit(1).get();
  const globalUsage = usage.data[0] || { charsUsed: 0, requestCount: 0 };

  return {
    ok: true,
    recentCards: recent.data,
    reviewCount: review.data.length,
    reviewCards: review.data,
    usage: {
      globalMonthlyCharsUsed: globalUsage.charsUsed || 0,
      warning: (globalUsage.charsUsed || 0) >= config.globalMonthlyWarningLimit,
      hardStopped: (globalUsage.charsUsed || 0) >= config.globalMonthlyHardLimit,
      translationEnabled: Boolean(config.translationEnabled),
      maintenanceMode: Boolean(config.maintenanceMode)
    }
  };
};

