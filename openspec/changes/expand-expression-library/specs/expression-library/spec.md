## MODIFIED Requirements

### Requirement: Users can browse Chinese expression packs
The system SHALL present six bundled expression packs with stable identifiers, categories, difficulty, item counts, Chinese expressions, usage context, and suggested tags. The library home SHALL display all six packs in a compact two-column grid and SHALL derive visible category filters from packs that contain content.

#### Scenario: User opens the expression library
- **WHEN** an authenticated user selects `表达库`
- **THEN** the system displays all six searchable packs with their accurate item counts and does not require a separate `查看全部` action

#### Scenario: User filters the library
- **WHEN** the user selects a visible category or enters a search term
- **THEN** the system displays only matching packs and matching recommended expressions

#### Scenario: Category has no content
- **WHEN** no bundled pack belongs to a possible category
- **THEN** the system does not display that category as a selectable filter

#### Scenario: User opens a pack
- **WHEN** the user selects any pack card
- **THEN** the system opens the existing pack-detail page for that pack

## ADDED Requirements

### Requirement: The bundled library covers practical communication domains
The system SHALL provide exactly 290 prompts across daily social (60), clarification and help (40), travel and transport (60), dining and shopping (40), workplace communication (60), and emergencies (30).

#### Scenario: Library content is validated
- **WHEN** the bundled expression data is verified
- **THEN** all six required packs exist, each pack has its required item count, and the combined total is 290

#### Scenario: Expression metadata is validated
- **WHEN** an expression is included in a pack
- **THEN** it has a globally unique stable ID, non-empty Chinese text, disambiguating context, an internal group, and at least one suggested tag

### Requirement: Bundled prompts protect personal information
The system MUST exclude self-introduction prompts and MUST NOT prefill or solicit a learner's real name, address, employer, phone number, identity-document information, or detailed personal itinerary in bundled expressions.

#### Scenario: Content is reviewed for privacy
- **WHEN** bundled expression content is prepared for release
- **THEN** prompts containing self-identification or concrete personal-detail templates fail content review and are not shipped

### Requirement: Users receive honest rotating recommendations
The system SHALL label locally selected bundled expressions as `今日推荐`, SHALL display a working `换一批` action, and MUST NOT imply that the selection represents other users' behavior.

#### Scenario: User opens the library on a new day
- **WHEN** the library initializes with no active search or category filter
- **THEN** the system selects the first recommendation batch deterministically from the current local date

#### Scenario: User requests another batch
- **WHEN** the user selects `换一批`
- **THEN** the system displays the next non-duplicating batch from the active recommendation pool and wraps only after the pool is exhausted

#### Scenario: User acts on a recommendation
- **WHEN** the user selects an unadded recommended expression
- **THEN** the system opens translation confirmation for that expression

#### Scenario: Recommended expression was already added
- **WHEN** a recommended expression maps to an existing active personal card
- **THEN** the system displays its added state and opens the existing card when selected

### Requirement: Added-state detection remains accurate for large card libraries
The system SHALL inspect all available pages needed to build the expression-provenance index within a documented safety bound rather than relying only on the first page of personal cards.

#### Scenario: Imported card is beyond the first page
- **WHEN** a personal card linked to a library expression is not present in the first card page but is present in a later available page
- **THEN** the expression is still displayed as already added and cannot create an accidental duplicate
