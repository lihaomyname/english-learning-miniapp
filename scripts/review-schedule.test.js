const assert = require('assert');
const {
  REVIEW_INTERVAL_DAYS,
  dateKey,
  dateKeyAfterDays,
  isReviewDue,
  nextSchedule
} = require('../cloudfunctions/reviewCard/review-schedule');
const { isDue } = require('../cloudfunctions/getHomeSummary/review-schedule');
const { deriveReviewState } = require('../miniprogram/utils/review-state');

const reviewTime = new Date('2026-06-18T02:00:00.000Z');

assert.deepStrictEqual(REVIEW_INTERVAL_DAYS, [1, 3, 7, 15, 30]);
assert.strictEqual(dateKey(reviewTime), '2026-06-18');
assert.strictEqual(dateKey(new Date('2026-06-18T16:30:00.000Z')), '2026-06-19');
assert.strictEqual(dateKeyAfterDays(1, reviewTime), '2026-06-19');
assert.strictEqual(isReviewDue('', '2026-06-18'), true);
assert.strictEqual(isReviewDue('2026-06-18', '2026-06-18'), true);
assert.strictEqual(isReviewDue('2026-06-17', '2026-06-18'), true);
assert.strictEqual(isReviewDue('2026-06-19', '2026-06-18'), false);

assert.deepStrictEqual(nextSchedule(0, true, reviewTime), {
  reviewStage: 1,
  nextReviewDate: '2026-06-21',
  lastReviewedDay: '2026-06-18'
});
assert.deepStrictEqual(nextSchedule(1, true, reviewTime), {
  reviewStage: 2,
  nextReviewDate: '2026-06-25',
  lastReviewedDay: '2026-06-18'
});
assert.deepStrictEqual(nextSchedule(4, true, reviewTime), {
  reviewStage: 4,
  nextReviewDate: '2026-07-18',
  lastReviewedDay: '2026-06-18'
});
assert.deepStrictEqual(nextSchedule(3, false, reviewTime), {
  reviewStage: 0,
  nextReviewDate: '2026-06-19',
  lastReviewedDay: '2026-06-18'
});

assert.strictEqual(isDue({}, '2026-06-18'), true);
assert.strictEqual(isDue({ nextReviewDate: '2026-06-17' }, '2026-06-18'), true);
assert.strictEqual(isDue({ nextReviewDate: '2026-06-18' }, '2026-06-18'), true);
assert.strictEqual(isDue({ nextReviewDate: '2026-06-19' }, '2026-06-18'), false);

assert.strictEqual(deriveReviewState(0, 0, 0), 'empty');
assert.strictEqual(deriveReviewState(3, 2, 1), 'pending');
assert.strictEqual(deriveReviewState(3, 0, 2), 'completed');
assert.strictEqual(deriveReviewState(3, 0, 0), 'idle');

console.log('Spaced review verification passed.');
