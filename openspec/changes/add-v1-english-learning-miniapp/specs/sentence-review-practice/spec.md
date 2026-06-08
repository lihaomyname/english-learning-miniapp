## ADDED Requirements

### Requirement: Pronunciation playback
The system SHALL allow a logged-in user to play pronunciation for a sentence card from capture preview, card detail, and review views when pronunciation is available.

#### Scenario: User plays pronunciation on card detail
- **WHEN** a logged-in user taps the pronunciation control on a card detail page
- **THEN** the system plays pronunciation for the sentence card

#### Scenario: Pronunciation is unavailable
- **WHEN** pronunciation playback is unavailable for a sentence card
- **THEN** the system shows a non-blocking unavailable state and keeps card viewing and review usable

### Requirement: Hidden-answer review
The system SHALL provide a review mode that initially hides the translated answer and requires the user to reveal it before judging memory.

#### Scenario: Review card appears
- **WHEN** a logged-in user starts review
- **THEN** the system displays the prompt sentence and hides the translated answer

#### Scenario: User reveals answer
- **WHEN** a logged-in user taps show answer
- **THEN** the system displays the hidden translation for the current card

### Requirement: Review result tracking
The system SHALL allow a logged-in user to mark a reviewed card as remembered or not remembered and persist the result.

#### Scenario: User marks card remembered
- **WHEN** a logged-in user marks a revealed review card as remembered
- **THEN** the system updates the card review state as remembered and moves to the next review item or completion state

#### Scenario: User marks card not remembered
- **WHEN** a logged-in user marks a revealed review card as not remembered
- **THEN** the system updates the card review state as not remembered and moves to the next review item or completion state

### Requirement: Home review entry
The system SHALL show a review entry on the home page for logged-in users based on available cards and simple review state.

#### Scenario: User has cards available for review
- **WHEN** a logged-in user opens the home page with cards available for review
- **THEN** the system shows a review entry with the number of suggested cards

#### Scenario: User has no cards available for review
- **WHEN** a logged-in user opens the home page without cards available for review
- **THEN** the system shows a calm empty review state and keeps quick capture available

