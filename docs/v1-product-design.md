# V1 Product Design

## Product Positioning

This mini program helps users capture useful daily English sentence expressions and turn them into bilingual cards that can be listened to, reviewed, and remembered.

V1 is not a full English course app. It is a focused personal sentence-expression memory tool.

## V1 Goal

Let a logged-in user complete this loop:

```text
Enter one sentence
  -> translate it
  -> save it as a sentence card
  -> play pronunciation
  -> review it with the answer hidden
  -> mark remembered or not remembered
```

## Product Principles

- Sentence expressions are the primary learning unit.
- Special words inside a sentence can be added as notes, but words are not the main object in V1.
- Collection view shows full bilingual information.
- Review view hides part of the bilingual information first, so the user recalls before seeing the answer.
- Login is required before using the app.
- Translation must stay free in early launch through strict usage limits and caching.

## V1 Scope

### Included

- WeChat login gate.
- Quick sentence capture.
- Chinese-to-English and English-to-Chinese translation.
- Editable translation result before saving.
- Sentence card creation.
- Card list, search, and tag filtering.
- Card detail view.
- Pronunciation playback.
- Basic review mode.
- Remembered / not remembered state.
- Translation cost controls.

### Deferred

- Recording comparison.
- Pronunciation scoring.
- OCR photo import.
- Speech-to-text input.
- AI-generated expanded explanations.
- Social sharing.
- Ranking or check-in gamification.
- Complex spaced repetition algorithm.

## Core Object: Sentence Card

```text
SentenceCard
├─ id
├─ userId
├─ sourceText
├─ sourceLanguage
├─ targetLanguage
├─ translatedText
├─ pronunciationText
├─ wordNotes
├─ tags
├─ masteryStatus
├─ reviewStats
├─ createdAt
└─ updatedAt
```

`wordNotes` can contain multiple short notes for special words or phrases in the sentence.

## Page Structure

```text
Login
  -> Home
      -> Quick Capture
      -> Card Library
      -> Review

Card Library
  -> Card Detail
      -> Review
```

## Pages

### Login Page

Purpose: require identity before any translation or card data is created.

Main elements:

- WeChat login button.
- Short product name and one-line value proposition.
- No guest mode.

States:

- Not logged in: only login entry is available.
- Login failed: show retry state.
- Logged in: enter Home.

### Home Page

Purpose: show the next useful action immediately.

Main modules:

- Today Review: number of cards due or suggested for review.
- Quick Capture: primary action.
- Recent Cards: latest saved sentence cards.
- Monthly Free Translation Usage: compact usage indicator or warning when near limit.

### Quick Capture Page

Purpose: save one sentence with as few steps as possible.

Main modules:

- Sentence input.
- Source language auto-detect or manual switch.
- Translate button.
- Translation result, editable.
- Pronunciation preview.
- Tag chips.
- Special word notes.
- Save card button.

Rules:

- Single input must be limited to 300 characters in V1.
- User must be logged in.
- Translation request must pass user and global quota checks.
- Cached translations should be reused automatically.
- If translation quota is exhausted, user can still manually enter translation and save the card.

### Card Library Page

Purpose: find and revisit saved expressions.

Main modules:

- Search box.
- Tag filters.
- Card list sorted by recent update by default.
- Bilingual preview with English as primary text.
- Mastery status indicator.

### Card Detail Page

Purpose: provide full learning context.

Main modules:

- English sentence.
- Chinese translation.
- Pronunciation playback.
- Tags.
- Special word notes.
- Manual edit entry.
- Start review button.

### Review Page

Purpose: make the user recall before seeing the full answer.

Main modules:

- Prompt sentence, usually English first.
- Hidden translation area.
- Show Answer button.
- Pronunciation playback.
- Remembered button.
- Not Remembered button.

Rules:

- The answer is hidden when a review card first appears.
- User can reveal the answer before marking the card.
- Marking remembered or not remembered updates the card review state.

## Translation Cost Control

Volcengine text translation currently provides a monthly free character allowance, but the app must not rely on platform shutdown behavior to prevent costs.

V1 protection model:

```text
Frontend
  -> Backend / Cloud Function
      -> Auth check
      -> Input length check
      -> User quota check
      -> Global quota check
      -> Translation cache lookup
      -> Volcengine translation call only when needed
```

Suggested initial limits:

- Single input: 300 characters.
- Per user per day: 30 translations or 5,000 characters.
- Per user per month: 500 translations or 80,000 characters.
- Whole app per month: 1,500,000 characters.
- Warning threshold: 1,200,000 characters.
- Hard stop threshold: 1,500,000 characters.

When the hard stop threshold is reached, the app must stop automatic translation and keep manual card creation available.

## Prototype

![V1 High Fidelity Prototype](assets/v1-high-fidelity-prototype.png)

## V1 Todo Summary

- Confirm mini program technology stack.
- Confirm backend or cloud function provider.
- Confirm Volcengine credential storage approach.
- Implement login gate.
- Implement sentence card data model.
- Implement translation proxy with quotas and cache.
- Implement V1 pages.
- Implement review state updates.
- Add usage warning and quota exhausted states.

