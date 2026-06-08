## Context

This is a new project for a WeChat mini program that helps users learn English through daily sentence expressions. The product is being designed for public launch, but the early-stage budget target is free operation, so Volcengine translation usage must be guarded by application-level quotas before any paid overage can occur.

There is no existing application code in this project yet. V1 establishes the product structure, data model, login boundary, translation safety model, and implementation path.

## Goals / Non-Goals

**Goals:**

- Build a login-required V1 mini program experience for capturing, translating, saving, listening to, and reviewing sentence cards.
- Keep the primary learning unit as a full sentence expression.
- Support optional notes for special words or phrases inside the sentence.
- Provide full bilingual display during capture/detail viewing and hidden-answer display during review.
- Protect the free translation budget with backend-side authentication, quota checks, input limits, caching, and a global hard stop.
- Keep manual card creation available when automatic translation is unavailable.

**Non-Goals:**

- Recording comparison and pronunciation scoring.
- OCR import and speech-to-text input.
- Public sharing, social feeds, leaderboards, or check-in systems.
- Complex spaced repetition algorithms.
- Direct frontend calls to Volcengine APIs.

## Decisions

### Require login before product access

V1 will not support guest mode. The app must require login before capture, translation, card storage, review, or usage counters are available.

Rationale: login allows per-user quotas, private card storage, and abuse control. A guest mode would make free-tier protection weaker and create data migration complexity later.

Alternative considered: allow limited guest usage. Rejected for V1 because the product is planned for launch and translation abuse prevention is a first-order requirement.

### Use a backend or cloud function as the translation proxy

The mini program frontend must call an owned backend or cloud function for translation. That service will call Volcengine after checking authentication, input length, per-user quotas, global quotas, and cache.

Rationale: Volcengine credentials must never be shipped to the mini program client. The proxy is also the natural place to enforce budget controls and cache translations.

Alternative considered: call Volcengine directly from the mini program. Rejected because API credentials would be exposed and usage could be abused.

### Treat sentence cards as the central domain model

The app will store each useful expression as a `SentenceCard` with source text, translated text, tags, word notes, pronunciation text, and review state.

Rationale: this keeps V1 focused on real expressions the user wants to remember. Word notes stay attached to the sentence instead of becoming a separate vocabulary system too early.

Alternative considered: make words the primary model and attach examples. Rejected because the user goal is daily sentence expression learning.

### Use simple review state before spaced repetition

V1 will use hidden-answer recall plus remembered / not remembered actions. The app can derive basic review suggestions from creation time, last reviewed time, and remembered status.

Rationale: active recall is the most important behavior to prove first. A full scheduling algorithm can wait until there is real usage data.

Alternative considered: implement a full spaced repetition scheduler in V1. Deferred to keep scope small.

### Enforce free-tier budget in application code

V1 will set application-level thresholds below the provider free allowance. Suggested values are 1,200,000 characters for warning and 1,500,000 characters for hard stop per natural month.

Rationale: provider-side billing can be delayed, and postpaid products may not stop immediately when balance runs out. The app should fail closed before paid usage begins.

Alternative considered: rely on Volcengine console alerts only. Rejected because alerts are helpful but not sufficient as the only protection.

## Risks / Trade-offs

- Translation quota is exhausted during early public launch -> Show clear quota-exhausted state and allow manual translation entry.
- Translation cache returns stale or low-quality translation -> Allow users to edit translated text before saving and from card detail.
- Login friction reduces first-use conversion -> Keep login screen lightweight and make the first post-login action Quick Capture.
- Simple review logic is less optimized than spaced repetition -> Accept for V1 and use review behavior data to guide V1.1.
- Backend quota counters can become inconsistent under concurrent requests -> Use atomic increments or transactional updates when consuming quota.
- Provider API errors block capture flow -> Let users manually fill translation and save a card without automatic translation.

## Migration Plan

This is a new project, so no data migration is required.

Deployment path:

1. Create the mini program frontend and backend/cloud function foundation.
2. Configure Volcengine credentials only in server-side secret storage.
3. Implement login, quota counters, translation cache, and card persistence.
4. Launch with a small user group and monitor monthly translation usage.
5. Keep automatic translation disabled if global usage reaches the hard stop threshold.

Rollback strategy:

- Disable automatic translation at the backend feature flag or hard-stop layer.
- Keep manual card creation and review available.

## Open Questions

- Which backend runtime should be used: WeChat CloudBase, an existing Java/Spring backend, or a lightweight Node service?
- Which login identity should be authoritative for V1: WeChat openid only, or openid plus an internal user id?
- Which pronunciation source should be used in V1: built-in mini program audio/TTS capability, provider TTS, or generated static pronunciation URLs?
- Should search be local on the client for V1 scale, or server-side from the start?

