## Context

Cards currently use `masteryStatus` as both a learning result and a scheduling mechanism. A remembered card disappears forever, while a not-remembered card is immediately due again. The home summary therefore cannot distinguish completed daily work from an empty library or a day with no scheduled work.

The mini program has matching CloudBase and local-fallback implementations, so scheduling behavior must remain consistent in both paths. Existing production documents do not contain scheduling fields and must continue to work without a manual migration.

## Goals / Non-Goals

**Goals:**
- Give every active card a deterministic next-review date.
- Use fixed intervals of 1, 3, 7, 15, and 30 days.
- Keep overdue cards due until reviewed.
- Count a reviewed card once per day and show a truthful completion state.
- Make existing cards immediately eligible for their first scheduled review.

**Non-Goals:**
- Implement adaptive SM-2/FSRS difficulty scoring.
- Add push notifications, streaks, or penalties for overdue reviews.
- Backfill all production records before deployment.

## Decisions

### Store date keys instead of timestamps for schedule boundaries

Each card will store `nextReviewDate` and `lastReviewedDay` as `YYYY-MM-DD` strings calculated in Asia/Shanghai. Lexicographic comparison matches calendar order and avoids midnight ambiguity between the client and cloud runtime. Existing `lastReviewedAt` remains available for audit and display.

Alternatives considered:
- Timestamp-only scheduling: precise, but creates avoidable timezone and midnight behavior for a daily task.
- Client-provided date: rejected because it can drift or be manipulated; cloud functions calculate authoritative dates.

### Use an index into a fixed interval table

`reviewStage` is zero-based against `[1, 3, 7, 15, 30]`. New cards start at stage 0 and are due the next day. A remembered result advances one stage, capped at the 30-day stage. A not-remembered result resets to stage 0 and schedules the next day. The next date is always calculated from the actual review day, not the missed due date.

### Derive completion from both pending and reviewed-today counts

The home summary returns `totalCardCount`, `reviewCount`, and `reviewedTodayCount`. UI state is derived as follows:
- no cards when total is zero;
- pending when review count is positive;
- completed when pending is zero and reviewed today is positive;
- no task today when cards exist but both daily counts are zero.

This avoids claiming completion for a new or already-mastered empty schedule.

### Protect future schedules by date, regardless of entry point

The cloud function compares `nextReviewDate` with the current Asia/Shanghai date for every review submission. If the date is in the future, the interaction completes without changing scheduling or review-result fields. If the card is due, overdue, or legacy data has no date, the result updates the schedule normally. Entry point and client-provided mode do not affect this decision.

The API returns an internal `scheduleUpdated` boolean so the client can use neutral completion feedback for an early review without exposing scheduling mechanics in a toast.

### Treat legacy cards as due

Cards without `nextReviewDate` are included as due and receive scheduling fields after their next review. This provides lazy migration and avoids a separate production data script.

### Compute the V1 summary from paginated active cards

`getHomeSummary` reads the user's active cards in bounded CloudBase pages and derives recent, due, legacy, and reviewed-today groups in memory. This avoids requiring a new compound index during deployment while still counting every due card. The review payload remains capped at 20 cards per batch.

Alternative considered:
- Separate indexed count and list queries: more scalable at high per-user card volume, but adds deployment-time index setup and duplicates legacy/scheduled query paths. This can replace the V1 approach later without changing the API contract.

## Risks / Trade-offs

- [Summary reads every active card for the user] -> Fetch in pages and return only 20 review cards; introduce indexed aggregate queries if per-user libraries grow materially.
- [Fixed intervals ignore individual difficulty] -> Keep the data model small for V1 and leave room for a future adaptive scheduler.
- [A user may have more due cards than one returned batch] -> Count all due cards while returning a bounded batch; only show the completed state when the full pending count reaches zero.
- [Older manually remembered cards become due once after deployment] -> Accept this as the safest way to enroll them into the new schedule without silently excluding them forever.
- [Users may not understand why early review behaves differently] -> Add a first-use review-rules sheet and a persistent lightweight entry on the review page.

## Migration Plan

1. Deploy `createCard`, `reviewCard`, and `getHomeSummary` together.
2. Upload the mini-program client after the cloud functions are available.
3. Existing cards are lazily migrated on review; no destructive database update is required.
4. Rollback can ignore the added fields and return to `masteryStatus` filtering.

## Open Questions

None for V1. The 30-day interval remains the maximum until an adaptive scheduler is proposed.
