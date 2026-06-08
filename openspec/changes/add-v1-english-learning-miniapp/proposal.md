## Why

English learners need a lightweight way to turn daily useful expressions into durable memory, not just one-off translations. V1 should prove the core loop: capture one sentence, translate it, save it as a sentence card, listen to pronunciation, and review it later with hidden-answer recall.

The app is planned for public launch while staying free in the early stage, so translation cost control and login-gated usage must be part of the first version rather than a later optimization.

## What Changes

- Create a new WeChat mini program product foundation for an English sentence-expression learning app.
- Require login before users can access capture, translation, card storage, and review features.
- Add quick sentence capture for Chinese or English input, with editable translation results.
- Save captured content as sentence cards centered on full expressions, with optional notes for special words.
- Add card library and card detail views for browsing bilingual content, notes, tags, and pronunciation.
- Add a basic review mode that hides part of the bilingual content until the user reveals the answer.
- Add free-tier translation cost controls, including per-user limits, global monthly limits, single-input length limits, cache reuse, and graceful fallback to manual entry.
- Exclude V1 advanced features such as recording comparison, pronunciation scoring, OCR import, speech-to-text input, social sharing, and complex spaced repetition.

## Capabilities

### New Capabilities

- `login-gated-free-translation`: Covers required login, translation request limits, cache behavior, and free-tier budget protection.
- `sentence-card-library`: Covers sentence-card creation, storage fields, listing, searching, filtering, detail viewing, and manual editing.
- `sentence-review-practice`: Covers hidden-answer review, pronunciation playback during learning, and simple remembered/not-remembered state tracking.

### Modified Capabilities

- None.

## Impact

- New project directory: `/Users/lihao/IdeaProjects/english-learning-miniapp`.
- New OpenSpec change: `openspec/changes/add-v1-english-learning-miniapp`.
- Future implementation will likely include a WeChat mini program frontend, a backend or cloud function layer for secret-safe translation calls, persistent storage for users/cards/usage counters, and integration with Volcengine text translation.
- Translation API keys must remain server-side; the mini program frontend must never directly call Volcengine with permanent credentials.
