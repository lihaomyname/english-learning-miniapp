## ADDED Requirements

### Requirement: Login required before app usage
The system SHALL require a user to be logged in before accessing sentence capture, translation, card library, card detail, or review features.

#### Scenario: Unauthenticated user opens the app
- **WHEN** an unauthenticated user opens the mini program
- **THEN** the system displays the login entry and does not expose capture, translation, library, detail, or review actions

#### Scenario: Authenticated user opens the app
- **WHEN** an authenticated user opens the mini program
- **THEN** the system displays the home page with quick capture, today's review, and recent cards

### Requirement: Translation credentials stay server-side
The system MUST call Volcengine translation only from a backend or cloud function that stores credentials outside the mini program client.

#### Scenario: Client requests translation
- **WHEN** the mini program requests translation
- **THEN** the request is sent to the owned backend or cloud function rather than directly to Volcengine

### Requirement: Translation request validation
The system SHALL validate login status, single-input length, per-user quota, and global quota before calling the translation provider.

#### Scenario: Input exceeds the length limit
- **WHEN** a logged-in user submits text longer than the configured single-input limit
- **THEN** the system rejects automatic translation and explains the length limit

#### Scenario: User quota is exhausted
- **WHEN** a logged-in user exceeds the daily or monthly translation quota
- **THEN** the system blocks automatic translation for that user and keeps manual card entry available

#### Scenario: Global quota is exhausted
- **WHEN** monthly app-wide translation usage reaches the configured hard stop threshold
- **THEN** the system blocks all automatic translation calls and keeps manual card entry available

### Requirement: Translation cache reuse
The system SHALL reuse cached translation results for the same source text, source language, and target language before calling Volcengine.

#### Scenario: Cached translation exists
- **WHEN** a logged-in user requests translation for text that already has a matching cached result
- **THEN** the system returns the cached translation without consuming provider usage

#### Scenario: Cached translation does not exist
- **WHEN** a logged-in user requests translation for text without a matching cached result and all quota checks pass
- **THEN** the system calls Volcengine and stores the result in the translation cache

### Requirement: Free-tier usage visibility
The system SHALL track and expose enough usage state to warn before the monthly global free-tier budget is exhausted.

#### Scenario: Usage reaches warning threshold
- **WHEN** monthly app-wide translation usage reaches the configured warning threshold
- **THEN** the system surfaces a warning state for operations or administration

