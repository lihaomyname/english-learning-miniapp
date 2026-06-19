## Context

The current product supports user-created sentence cards, translation, pronunciation, and spaced review. It has no content discovery surface, and the two existing bottom menus are duplicated and inconsistent. The selected high-fidelity flow adds an expression-library home, a Chinese pack detail list, and a focused translation-confirmation screen.

V1 should be inexpensive, reversible, and maintainable without requiring the learner to operate a content-management system. Existing CloudBase translation and card creation remain the system of record for personal cards.

## Goals / Non-Goals

**Goals:**
- Provide useful Chinese expression prompts grouped into maintainable packs.
- Convert one selected expression into an editable translated personal card.
- Prevent accidental duplicate imports across devices.
- Match the selected Pocket English visual direction on common phone widths.
- Keep primary navigation consistent across top-level pages.

**Non-Goals:**
- Build an admin CMS, community submissions, ratings, or moderation.
- Import an entire pack into review at once.
- Add a new paid API, cloud function, or content database collection.
- Automatically publish unreviewed AI-generated English content.

## Decisions

### Keep V1 content bundled and version-controlled

Expression packs live in a structured mini-program data module with stable pack and item IDs, Chinese text, context, category, and suggested tags. This makes content reviewable in Git, deployable with the app, and easy to replace later with a cloud collection behind the same page model.

Alternative considered:
- Cloud content collections: more dynamic, but require import/admin tooling and operational permissions before the content workflow is proven.

### Translate only after a user selects an expression

The pack detail shows Chinese intent and context only. Selecting `加入` opens a focused confirmation page, calls the existing translation service, permits manual editing, supports pronunciation preview, and saves through `createCard`. This preserves the user's understanding of what they are learning and avoids bulk review overload.

### Store stable content provenance on personal cards

`createCard` accepts optional `sourceLibraryPackId` and `sourceLibraryItemId`. The library loads the user's cards and uses these IDs to show `已加入` and open the existing card instead of creating a duplicate. Existing cards remain valid because the new fields are optional.

### Replace duplicated menus with one shared component

A shared component owns the order `首页 | 表达库 | 记录 | 卡片 | 复习`, active state, navigation, and the prominent central record action. It appears on the home, expression-library, pack-detail, and card-library surfaces. Translation confirmation, capture, detail, and active review stay focused and omit it.

### Use generated pack-cover assets and a sourced icon set

Pack cards use purpose-made raster covers matching the selected mock. Navigation uses a consistent permissively licensed icon set rather than text glyphs or CSS drawings.

## Risks / Trade-offs

- [Bundled content requires an app release to update] -> Keep content IDs and schema cloud-ready; move to managed collections after validating usage.
- [Machine translation may be unnatural] -> Require an editable confirmation step before saving and retain the original Chinese context.
- [Translation is charged per selection] -> Translate only explicit selections and prevent duplicates; add shared caching in a later cloud-content version if usage warrants it.
- [Custom navigation is not a native tab bar] -> Centralize it in one component and use `reLaunch` for top-level destinations to avoid stack growth.
- [Generated visual assets may vary across screens] -> Use fixed aspect ratios and `aspectFill` with tested mobile breakpoints.

## Migration Plan

1. Add optional provenance fields to `createCard` and local fallback behavior.
2. Ship bundled content, pages, assets, and shared navigation in one mini-program upload.
3. Deploy the updated `createCard` cloud function before releasing the client.
4. Roll back to Git tag `rollback-before-expression-library-20260619` if the flow is rejected.

## Open Questions

None for V1. Pack-wide learning plans and cloud-managed content remain follow-up changes.
