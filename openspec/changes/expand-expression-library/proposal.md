## Why

The current expression library contains only two 30-item packs, while the interface exposes categories such as travel that have no content. Expanding the library into a balanced set of practical communication scenarios makes it useful beyond a feature demo and removes misleading or inactive discovery controls.

## What Changes

- Expand the bundled Chinese expression library to six curated packs and 290 expressions: daily social (60), clarification and help (40), travel and transport (60), dining and shopping (40), workplace communication (60), and emergencies (30).
- Exclude self-introduction prompts and prefilled personal details such as names, addresses, employers, phone numbers, identity documents, and itineraries.
- Replace the two large featured-pack cards with a compact two-column, three-row overview that exposes all six packs.
- Replace hard-coded category filters with categories derived from available packs so empty categories cannot be shown.
- Remove the redundant `查看全部` control when all packs are already visible.
- Rename the misleading `大家最近在学` section to `今日推荐`, show a small rotating selection of bundled expressions, and replace the inactive `查看更多` control with `换一批`.
- Preserve search, pack detail, translation confirmation, pronunciation preview, duplicate prevention, and personal-card saving behavior.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `expression-library`: Expand the bundled content taxonomy and change the library home discovery, filtering, recommendation, and privacy-safe content requirements.

## Impact

- Bundled expression content and its stable pack/item identifiers will expand substantially.
- The expression-library home page, pack filtering, recommendation rotation, and responsive card-grid styling will change.
- Existing translation, pronunciation, card creation, provenance fields, cloud database collections, and cloud functions remain compatible.
- Verification will need content-count, identifier-uniqueness, category, privacy, and interaction assertions for all six packs.
