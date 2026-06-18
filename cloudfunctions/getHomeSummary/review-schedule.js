const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000;

function dateKey(date = new Date()) {
  const local = new Date(date.getTime() + SHANGHAI_OFFSET_MS);
  const year = local.getUTCFullYear();
  const month = String(local.getUTCMonth() + 1).padStart(2, '0');
  const day = String(local.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isDue(card, today = dateKey()) {
  return !card.nextReviewDate || card.nextReviewDate <= today;
}

module.exports = { dateKey, isDue };
