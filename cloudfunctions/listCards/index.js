const cloud = require('wx-server-sdk');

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

  const page = Math.max(Number(event.page || 1), 1);
  const pageSize = Math.min(Math.max(Number(event.pageSize || 20), 1), 50);
  const keyword = String(event.keyword || '').trim();
  const tag = String(event.tag || '').trim();
  const cardId = String(event.cardId || '').trim();
  const query = {
    userId: user._id,
    deletedAt: _.exists(false)
  };

  if (cardId) query._id = cardId;
  if (tag) query.tags = tag;
  const result = await db
    .collection('sentence_cards')
    .where(query)
    .orderBy('updatedAt', 'desc')
    .limit(100)
    .get();

  const filtered = keyword
    ? result.data.filter((card) => {
        const haystack = `${card.sourceText || ''}\n${card.translatedText || ''}`.toLowerCase();
        return haystack.includes(keyword.toLowerCase());
      })
    : result.data;

  const tags = await db.collection('sentence_cards').where({
    userId: user._id,
    deletedAt: _.exists(false)
  }).field({ tags: true }).get();
  const tagSet = new Set();
  tags.data.forEach((item) => (item.tags || []).forEach((itemTag) => tagSet.add(itemTag)));

  return {
    ok: true,
    cards: filtered.slice((page - 1) * pageSize, page * pageSize),
    tags: Array.from(tagSet),
    page,
    pageSize
  };
};
