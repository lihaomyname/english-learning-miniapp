const REVIEW_INTERVAL_DAYS = [1, 3, 7, 15, 30];
const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000;

function shanghaiDate(date = new Date()) {
  return new Date(date.getTime() + SHANGHAI_OFFSET_MS);
}

function dateKey(date = new Date()) {
  const local = shanghaiDate(date);
  const year = local.getUTCFullYear();
  const month = String(local.getUTCMonth() + 1).padStart(2, '0');
  const day = String(local.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dateKeyAfterDays(days, date = new Date()) {
  const local = shanghaiDate(date);
  local.setUTCDate(local.getUTCDate() + days);
  const year = local.getUTCFullYear();
  const month = String(local.getUTCMonth() + 1).padStart(2, '0');
  const day = String(local.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function nextSchedule(currentStage, remembered, date = new Date()) {
  const normalizedStage = Math.max(0, Math.min(Number(currentStage) || 0, REVIEW_INTERVAL_DAYS.length - 1));
  const reviewStage = remembered
    ? Math.min(normalizedStage + 1, REVIEW_INTERVAL_DAYS.length - 1)
    : 0;
  return {
    reviewStage,
    nextReviewDate: dateKeyAfterDays(REVIEW_INTERVAL_DAYS[reviewStage], date),
    lastReviewedDay: dateKey(date)
  };
}

function isReviewDue(nextReviewDate, today = dateKey()) {
  return !nextReviewDate || nextReviewDate <= today;
}

module.exports = { REVIEW_INTERVAL_DAYS, dateKey, dateKeyAfterDays, isReviewDue, nextSchedule };
