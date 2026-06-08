## ADDED Requirements

### Requirement: Sentence card creation
The system SHALL allow a logged-in user to create a sentence card from one Chinese or English sentence with an editable translation.

#### Scenario: User saves translated sentence
- **WHEN** a logged-in user enters a sentence, receives or manually enters a translation, and taps save
- **THEN** the system creates a sentence card owned by that user

#### Scenario: Translation is manually edited before save
- **WHEN** a logged-in user edits the translated text before saving
- **THEN** the system stores the edited translation on the sentence card

### Requirement: Sentence card fields
The system SHALL store sentence cards with source text, source language, target language, translated text, tags, optional word notes, mastery status, and timestamps.

#### Scenario: Card contains optional word notes
- **WHEN** a logged-in user adds notes for special words or phrases
- **THEN** the system stores those notes with the sentence card

#### Scenario: Card is created without word notes
- **WHEN** a logged-in user saves a sentence card without word notes
- **THEN** the system creates the card successfully

### Requirement: Card library listing
The system SHALL display a logged-in user's sentence cards in a library view sorted by recent update by default.

#### Scenario: User opens library with saved cards
- **WHEN** a logged-in user opens the card library
- **THEN** the system shows only that user's sentence cards

#### Scenario: User has no saved cards
- **WHEN** a logged-in user opens the card library with no saved cards
- **THEN** the system shows an empty state with an entry to quick capture

### Requirement: Card search and tag filtering
The system SHALL allow a logged-in user to search cards by English or Chinese text and filter cards by tag.

#### Scenario: Search matches saved card
- **WHEN** a logged-in user searches for text contained in a saved card
- **THEN** the system displays matching cards

#### Scenario: Tag filter is selected
- **WHEN** a logged-in user selects a tag filter
- **THEN** the system displays cards that include the selected tag

### Requirement: Card detail viewing and editing
The system SHALL allow a logged-in user to view and edit full card details including bilingual content, tags, and word notes.

#### Scenario: User opens card detail
- **WHEN** a logged-in user selects a card from the library or recent cards
- **THEN** the system displays the full sentence card detail

#### Scenario: User updates card notes
- **WHEN** a logged-in user edits notes on a sentence card
- **THEN** the system persists the updated notes

