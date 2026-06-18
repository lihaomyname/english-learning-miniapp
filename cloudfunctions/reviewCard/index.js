const cloud = require('wx-server-sdk');
const { isReviewDue, nextSchedule } = require('./review-schedule');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;

async function getUser(openid) {
  const result = await db.collection('users').where({ openid }).limit(1).get();
  return result.data[0] || null;
}

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return { ok: false, code: 'UNAUTHENTICATED', message: '请先登录' };

  const user = await getUser(OPENID);
  if (!user) return { ok: false, code: 'USER_NOT_FOUND', message: '请重新登录' };

  const cardId = String(event.cardId || '').trim();
  const result = event.result === 'remembered' ? 'remembered' : 'notRemembered';
  if (!cardId) return { ok: false, code: 'MISSING_CARD_ID', message: '缺少卡片 ID' };

  const owned = await db.collection('sentence_cards').where({ _id: cardId, userId: user._id }).limit(1).get();
  if (!owned.data.length) return { ok: false, code: 'NOT_FOUND', message: '卡片不存在' };
  const card = owned.data[0];
  if (!isReviewDue(card.nextReviewDate)) {
    return { ok: true, scheduleUpdated: false };
  }
  const schedule = nextSchedule(card.reviewStage, result === 'remembered');

  await db.collection('sentence_cards').doc(cardId).update({
    data: {
      masteryStatus: result,
      ...schedule,
      reviewCount: _.inc(1),
      rememberedCount: result === 'remembered' ? _.inc(1) : _.inc(0),
      notRememberedCount: result === 'notRemembered' ? _.inc(1) : _.inc(0),
      lastReviewedAt: db.serverDate(),
      updatedAt: db.serverDate()
    }
  });

  return { ok: true, scheduleUpdated: true };
};
