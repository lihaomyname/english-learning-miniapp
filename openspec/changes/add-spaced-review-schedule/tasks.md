## 1. Scheduling Data

- [x] 1.1 Add Asia/Shanghai date-key and fixed-interval scheduling helpers to the affected cloud functions
- [x] 1.2 Initialize new cards with stage-zero scheduling fields in cloud and local fallback creation
- [x] 1.3 Update review results to advance, cap, or reset the schedule from the actual review day

## 2. Daily Summary

- [x] 2.1 Query scheduled due cards and legacy unscheduled cards while keeping overdue cards pending
- [x] 2.2 Return total-card, pending-review, and reviewed-today counts from cloud and local summaries
- [x] 2.3 Preserve a bounded review-card batch without reporting false daily completion

## 3. User Experience

- [x] 3.1 Derive the home review state from summary counts
- [x] 3.2 Render distinct empty-library, pending, completed, and no-task messages
- [x] 3.3 Update the review empty state so completion is not confused with having no cards

## 4. Verification

- [x] 4.1 Extend project verification for interval progression, overdue behavior, and daily state rules
- [x] 4.2 Run project verification and OpenSpec validation

## 5. Early Practice Safety

- [x] 5.1 Add an authoritative cloud and local guard that preserves future-card schedules
- [x] 5.2 Return internal schedule status and render neutral early-review completion feedback
- [x] 5.3 Add the first-use review-rules bottom sheet
- [x] 5.4 Keep a lightweight review-rules entry available for reopening
- [x] 5.5 Verify early-practice behavior and validate the updated change
