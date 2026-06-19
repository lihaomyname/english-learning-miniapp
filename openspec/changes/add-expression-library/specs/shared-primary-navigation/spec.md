## ADDED Requirements

### Requirement: Top-level pages share one navigation model
The system SHALL display the same ordered primary navigation on all supported top-level pages.

#### Scenario: Navigation is rendered
- **WHEN** the user is on the home, expression-library, pack-detail, or card-library page
- **THEN** the system displays `首页 | 表达库 | 记录 | 卡片 | 复习` with the current destination highlighted

#### Scenario: User selects record
- **WHEN** the user selects the central `记录` action
- **THEN** the system opens the focused quick-record page

#### Scenario: User changes top-level destination
- **WHEN** the user selects another top-level destination
- **THEN** the system opens it without accumulating duplicate navigation pages

### Requirement: Focused tasks omit primary navigation
The system SHALL omit primary navigation where bottom actions are part of a focused task.

#### Scenario: User performs a focused task
- **WHEN** the user is translating, manually recording, viewing card details, or completing an active review
- **THEN** the system leaves the bottom area available for task-specific controls
