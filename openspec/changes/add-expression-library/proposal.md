## Why

Users currently have to invent every sentence card themselves, which makes learning dependent on remembering to capture content. A curated Chinese expression library gives learners useful prompts they can understand, then reuses the existing translation and card workflow to turn selected expressions into personal study material.

## What Changes

- Add an `表达库` with searchable, categorized Chinese expression packs.
- Ship a maintainable V1 content bundle with daily and workplace expressions, including usage context and suggested tags.
- Allow a user to add one expression at a time by opening a translation-confirmation flow, editing the English result, previewing pronunciation, and saving through the existing card service.
- Mark expressions already added by the current user and prevent accidental duplicate cards.
- Replace duplicated page-specific bottom menus with one shared five-position navigation: 首页、表达库、记录、卡片、复习.
- Keep focused flows such as translation confirmation, card detail, and active review free of the bottom menu.

## Capabilities

### New Capabilities
- `expression-library`: Browsing Chinese expression packs and converting individual expressions into translated personal cards.
- `shared-primary-navigation`: Consistent primary navigation across top-level pages with a prominent central record action.

### Modified Capabilities

None.

## Impact

- New mini-program pages for the expression library, pack detail, and translation confirmation.
- New bundled content data and local added-state tracking tied to saved cards.
- Existing translation, pronunciation, and card-creation services are reused without a new cloud function or database collection.
- Home and card-library pages adopt a shared navigation component.
