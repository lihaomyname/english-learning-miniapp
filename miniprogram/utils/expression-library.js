const cloud = require('../services/cloud');

const CARD_PAGE_SIZE = 50;
const MAX_CARD_PAGES = 2;

function getDateSeed(date = new Date()) {
  return Number(`${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`);
}

function rotateForSeed(items, seed) {
  if (!items.length) return [];
  const start = Math.abs(Number(seed) || 0) % items.length;
  return items.slice(start).concat(items.slice(0, start));
}

function getRecommendationBatch(items, offset, batchSize = 4) {
  if (!items.length) return { items: [], offset: 0, nextOffset: 0 };
  const safeOffset = Math.max(Number(offset) || 0, 0) % items.length;
  const size = Math.min(batchSize, items.length - safeOffset);
  const nextOffset = safeOffset + size >= items.length ? 0 : safeOffset + size;
  return {
    items: items.slice(safeOffset, safeOffset + size),
    offset: safeOffset,
    nextOffset
  };
}

async function loadLibraryCardMap() {
  const cardMap = {};

  for (let page = 1; page <= MAX_CARD_PAGES; page += 1) {
    const result = await cloud.listCards({ page, pageSize: CARD_PAGE_SIZE });
    if (!result.ok) throw new Error(result.message || '卡片加载失败');

    const cards = result.cards || [];
    cards.forEach((card) => {
      if (card.sourceLibraryItemId) cardMap[card.sourceLibraryItemId] = card._id;
    });

    if (cards.length < CARD_PAGE_SIZE) break;
  }

  return cardMap;
}

module.exports = {
  getDateSeed,
  getRecommendationBatch,
  loadLibraryCardMap,
  rotateForSeed
};
