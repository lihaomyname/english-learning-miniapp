## ADDED Requirements

### Requirement: Users can browse Chinese expression packs
The system SHALL present bundled expression packs with stable identifiers, categories, difficulty, item counts, Chinese expressions, and usage context.

#### Scenario: User opens the expression library
- **WHEN** an authenticated user selects `表达库`
- **THEN** the system displays searchable recommended packs and common Chinese expressions

#### Scenario: User filters a pack
- **WHEN** the user selects a category in a pack
- **THEN** the system displays only expressions assigned to that category

### Requirement: Users can translate and save one expression
The system SHALL open a focused confirmation flow for one selected Chinese expression and SHALL allow the generated English translation to be edited before saving.

#### Scenario: Translation succeeds
- **WHEN** a user selects an expression that has not been added
- **THEN** the system opens the confirmation screen, generates an English translation, and permits pronunciation preview and editing

#### Scenario: Translation is unavailable
- **WHEN** automatic translation fails or is disabled
- **THEN** the system keeps the Chinese expression and allows the user to enter the English translation manually

#### Scenario: User saves the expression
- **WHEN** the user confirms a non-empty English translation
- **THEN** the system creates a personal card with suggested tags, content provenance, and the normal next-day review schedule

### Requirement: Duplicate imports are prevented
The system SHALL identify personal cards created from library items using stable provenance identifiers.

#### Scenario: Expression was already added
- **WHEN** the pack contains an item already present in the user's active cards
- **THEN** the system displays `已加入` and opens the existing card when selected

#### Scenario: Deleted imported card
- **WHEN** a previously imported card has been deleted
- **THEN** the expression becomes eligible to add again
