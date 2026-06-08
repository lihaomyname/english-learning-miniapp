## 1. Project Foundation

- [x] 1.1 Choose and scaffold the WeChat mini program frontend structure.
- [x] 1.2 Choose and scaffold the backend or cloud function runtime for server-side translation calls.
- [x] 1.3 Add environment configuration for server-side Volcengine credentials without exposing them to the mini program client.
- [x] 1.4 Define shared constants for translation limits, warning thresholds, hard stop thresholds, and input length limits.

## 2. Authentication

- [x] 2.1 Implement required WeChat login flow.
- [x] 2.2 Persist authenticated user identity with an internal user id.
- [x] 2.3 Block capture, translation, library, detail, and review routes for unauthenticated users.
- [x] 2.4 Add login failure and retry states.

## 3. Translation Safety Layer

- [x] 3.1 Implement the backend translation endpoint or cloud function.
- [x] 3.2 Add request authentication validation before translation.
- [x] 3.3 Enforce the V1 single-input length limit.
- [x] 3.4 Implement per-user daily translation usage counters.
- [x] 3.5 Implement per-user monthly translation usage counters.
- [x] 3.6 Implement app-wide monthly translation usage counters with warning and hard stop thresholds.
- [x] 3.7 Implement translation cache lookup by source text, source language, and target language.
- [x] 3.8 Call Volcengine only when authentication, quota checks, and cache lookup allow it.
- [x] 3.9 Return quota-exhausted responses that allow the frontend to continue manual card creation.

## 4. Sentence Card Data

- [x] 4.1 Implement the sentence card persistence model.
- [x] 4.2 Store source text, source language, target language, translated text, tags, word notes, mastery status, and timestamps.
- [x] 4.3 Add create sentence card operation.
- [x] 4.4 Add update sentence card operation for translation, tags, and word notes.
- [x] 4.5 Ensure users can only read and modify their own cards.

## 5. V1 Mini Program Pages

- [x] 5.1 Build the login page.
- [x] 5.2 Build the home page with today's review, quick capture, recent cards, and usage warning state.
- [x] 5.3 Build the quick capture page with sentence input, translation result editing, tags, word notes, pronunciation preview, and save action.
- [x] 5.4 Build the card library page with search, tag filtering, and card list.
- [x] 5.5 Build the card detail page with full bilingual display, notes, tags, pronunciation playback, edit entry, and review entry.
- [x] 5.6 Build the review page with hidden answer, show answer, remembered, and not remembered actions.

## 6. Pronunciation and Review

- [x] 6.1 Implement pronunciation playback source for V1.
- [x] 6.2 Add unavailable pronunciation state that does not block viewing or review.
- [x] 6.3 Implement review item selection from saved cards using simple review state.
- [x] 6.4 Persist remembered and not remembered review results.
- [x] 6.5 Update home review count based on available review items.

## 7. Verification

- [x] 7.1 Verify unauthenticated users cannot access protected app features.
- [ ] 7.2 Verify translation calls are blocked when user daily quota is exhausted.
- [ ] 7.3 Verify translation calls are blocked when global hard stop threshold is reached.
- [ ] 7.4 Verify repeated translation requests reuse cached results.
- [ ] 7.5 Verify users can manually save cards when automatic translation is unavailable.
- [ ] 7.6 Verify card library search and tag filtering.
- [ ] 7.7 Verify hidden-answer review and remembered/not-remembered state updates.
