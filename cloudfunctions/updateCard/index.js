const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();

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
  if (!cardId) return { ok: false, code: 'MISSING_CARD_ID', message: '缺少卡片 ID' };

  const owned = await db.collection('sentence_cards').where({ _id: cardId, userId: user._id }).limit(1).get();
  if (!owned.data.length) return { ok: false, code: 'NOT_FOUND', message: '卡片不存在' };

  const data = {
    updatedAt: db.serverDate()
  };
  ['sourceText', 'sourceLanguage', 'targetLanguage', 'translatedText', 'pronunciationText', 'pronunciationAudioUrl', 'masteryStatus'].forEach((field) => {
    if (event[field] !== undefined) data[field] = event[field];
  });
  if (Array.isArray(event.tags)) data.tags = event.tags.filter(Boolean).slice(0, 8);
  if (Array.isArray(event.wordNotes)) data.wordNotes = event.wordNotes.slice(0, 20);

  await db.collection('sentence_cards').doc(cardId).update({ data });
  return { ok: true };
};

