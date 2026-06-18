const cloud = require('wx-server-sdk');
const { dateKey, isDue } = require('./review-schedule');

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

async function getActiveCards(userId) {
  const pageSize = 100;
  const cards = [];
  let page = 0;
  let batch = [];

  do {
    const result = await db.collection('sentence_cards')
      .where({ userId, deletedAt: _.exists(false) })
      .skip(page * pageSize)
      .limit(pageSize)
      .get();
    batch = result.data || [];
    cards.push(...batch);
    page += 1;
  } while (batch.length === pageSize);

  return cards;
}

function timeValue(value) {
  if (!value) return 0;
  if (typeof value.getTime === 'function') return value.getTime();
  return new Date(value).getTime() || 0;
}

exports.main = async () => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return { ok: false, code: 'UNAUTHENTICATED', message: '请先登录' };

  const user = await getUser(OPENID);
  if (!user) return { ok: false, code: 'USER_NOT_FOUND', message: '请重新登录' };

  const config = await getConfig();
  const cards = await getActiveCards(user._id);
  const today = dateKey();
  const recentCards = cards
    .slice()
    .sort((left, right) => timeValue(right.updatedAt) - timeValue(left.updatedAt))
    .slice(0, 5);
  const pendingCards = cards
    .filter((card) => isDue(card, today))
    .sort((left, right) => {
      const dateOrder = String(left.nextReviewDate || '').localeCompare(String(right.nextReviewDate || ''));
      return dateOrder || timeValue(left.updatedAt) - timeValue(right.updatedAt);
    });
  const reviewedTodayCount = cards.filter((card) => card.lastReviewedDay === today).length;

  const usage = await db.collection('usage_counters').where({
    scope: 'global',
    periodType: 'month',
    periodKey: monthKey()
  }).limit(1).get();
  const globalUsage = usage.data[0] || { charsUsed: 0, requestCount: 0 };

  return {
    ok: true,
    recentCards,
    totalCardCount: cards.length,
    reviewCount: pendingCards.length,
    reviewedTodayCount,
    reviewCards: pendingCards.slice(0, 20),
    usage: {
      globalMonthlyCharsUsed: globalUsage.charsUsed || 0,
      warning: (globalUsage.charsUsed || 0) >= config.globalMonthlyWarningLimit,
      hardStopped: (globalUsage.charsUsed || 0) >= config.globalMonthlyHardLimit,
      translationEnabled: Boolean(config.translationEnabled),
      maintenanceMode: Boolean(config.maintenanceMode)
    }
  };
};
