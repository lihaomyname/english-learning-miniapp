## 1. Curated Content

- [x] 1.1 Expand the daily-social pack to 60 privacy-safe expressions across its six defined internal groups while preserving retained item IDs
- [x] 1.2 Add the 40-item clarification-and-help pack with stable IDs, contexts, groups, and tags
- [x] 1.3 Add the 60-item travel-and-transport pack with stable IDs, contexts, groups, and tags
- [x] 1.4 Add the 40-item dining-and-shopping pack with stable IDs, contexts, groups, and tags
- [x] 1.5 Expand the workplace-communication pack to 60 expressions across its five defined internal groups while preserving retained item IDs
- [x] 1.6 Add the 30-item emergencies pack with stable IDs, contexts, groups, and tags
- [x] 1.7 Review all 290 prompts and remove self-introduction or personal-detail content

## 2. Pack Presentation And Filtering

- [x] 2.1 Add optimized visual cover assets and visual metadata for the four new packs
- [x] 2.2 Replace the large featured-pack layout with a responsive two-column, three-row grid showing all six packs
- [x] 2.3 Rename the pack section to `全部词包`, display the accurate pack count, and remove the inactive `查看全部` control
- [x] 2.4 Derive category chips and filtering behavior from available pack metadata so empty categories cannot appear
- [x] 2.5 Verify every pack card opens its corresponding existing pack-detail route and remains usable on common phone widths

## 3. Daily Recommendations

- [x] 3.1 Replace `大家最近在学` with `今日推荐` and remove the inactive `查看更多` control
- [x] 3.2 Implement date-seeded initial recommendation selection from the active item pool
- [x] 3.3 Implement a working `换一批` action with non-duplicating four-item batches and wraparound behavior
- [x] 3.4 Apply active category and search filters to the recommendation pool while preserving added-card actions

## 4. Added-State Correctness

- [x] 4.1 Add a bounded paginated card-loading helper for building the complete library provenance index
- [x] 4.2 Use the complete provenance index on library and pack surfaces so imported cards beyond the first 50 remain marked as added
- [x] 4.3 Verify added recommendations open existing cards and unadded recommendations open translation confirmation

## 5. Verification

- [x] 5.1 Extend automated verification for six exact pack counts, the 290-item total, metadata completeness, and globally unique IDs
- [x] 5.2 Add content checks for prohibited self-introduction and personal-detail templates
- [x] 5.3 Add structural checks for derived categories, removed inactive controls, and bound `换一批` interaction
- [x] 5.4 Run project verification, OpenSpec validation, and diff checks and document any manual mini-program checks left to the user
