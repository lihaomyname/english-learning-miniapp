const cloud = require('wx-server-sdk');
const { dateKeyAfterDays } = require('./review-schedule');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();

function fail(code, message) {
  return { ok: false, code, message };
}

async function getUser(openid) {
  const result = await db.collection('users').where({ openid }).limit(1).get();
  return result.data[0] || null;
}

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return fail('UNAUTHENTICATED', '请先登录');

  const user = await getUser(OPENID);
  if (!user) return fail('USER_NOT_FOUND', '请重新登录');

  const sourceText = String(event.sourceText || '').trim();
  const translatedText = String(event.translatedText || '').trim();
  const sourceLibraryPackId = String(event.sourceLibraryPackId || '').trim().slice(0, 80);
  const sourceLibraryItemId = String(event.sourceLibraryItemId || '').trim().slice(0, 80);
  if (!sourceText) return fail('EMPTY_SOURCE_TEXT', '请输入原句');
  if (!translatedText) return fail('EMPTY_TRANSLATED_TEXT', '请填写释义');

  const now = db.serverDate();
  const card = {
    userId: user._id,
    openid: OPENID,
    sourceText,
    sourceLanguage: event.sourceLanguage || 'auto',
    targetLanguage: event.targetLanguage || 'zh',
    translatedText,
    pronunciationText: event.pronunciationText || sourceText,
    pronunciationAudioUrl: event.pronunciationAudioUrl || '',
    tags: Array.isArray(event.tags) ? event.tags.filter(Boolean).slice(0, 8) : [],
    wordNotes: Array.isArray(event.wordNotes) ? event.wordNotes.slice(0, 20) : [],
    sourceLibraryPackId,
    sourceLibraryItemId,
    masteryStatus: 'new',
    reviewCount: 0,
    rememberedCount: 0,
    notRememberedCount: 0,
    reviewStage: 0,
    nextReviewDate: dateKeyAfterDays(1),
    lastReviewedDay: '',
    lastReviewedAt: null,
    createdAt: now,
    updatedAt: now
  };

  const result = await db.collection('sentence_cards').add({ data: card });
  return {
    ok: true,
    cardId: result._id
  };
};
