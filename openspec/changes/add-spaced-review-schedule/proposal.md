## Why

The current review list treats every card not marked `remembered` as permanently due and removes remembered cards forever. This makes the "daily review" count ambiguous and prevents the product from reinforcing long-term memory with spaced repetition.

## What Changes

- Schedule cards through fixed review intervals of 1, 3, 7, 15, and 30 days.
- Keep overdue cards available until the user actually reviews them.
- Advance a card from the actual review date when the user remembers it; reset it to a next-day review when the user does not remember it.
- Allow users to practise a card before it is due without changing its review stage or next review date.
- Count only due cards that have not already been reviewed today as today's pending work.
- Distinguish between no cards, no review scheduled today, and genuinely completing today's review work.
- Preserve existing cards by treating missing scheduling fields as due for their first review.

## Capabilities

### New Capabilities
- `spaced-review-schedule`: Fixed-interval card scheduling, overdue handling, and truthful daily-review completion states.

### Modified Capabilities

None.

## Impact

- Cloud functions: `createCard`, `reviewCard`, and `getHomeSummary`.
- Local fallback behavior in `miniprogram/services/cloud.js`.
- Home and review page state rendering.
- Existing `sentence_cards` documents gain scheduling fields without requiring a destructive migration.
