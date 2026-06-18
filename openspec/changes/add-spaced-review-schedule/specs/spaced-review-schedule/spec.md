## ADDED Requirements

### Requirement: Cards receive a fixed spaced-review schedule
The system SHALL schedule active sentence cards using fixed intervals of 1, 3, 7, 15, and 30 days, calculated from the day the review result is submitted.

#### Scenario: New card receives its first review date
- **WHEN** a user creates a sentence card
- **THEN** the system schedules the card for review on the following calendar day at review stage zero

#### Scenario: Remembered card advances
- **WHEN** a user marks a due card as remembered
- **THEN** the system advances its review stage and schedules it using the next interval from the actual review day

#### Scenario: Maximum interval remains capped
- **WHEN** a user remembers a card already at the 30-day stage
- **THEN** the system keeps the card at that stage and schedules it 30 days from the actual review day

#### Scenario: Forgotten card resets
- **WHEN** a user marks a card as not remembered
- **THEN** the system resets the card to stage zero and schedules it for the following calendar day

### Requirement: Overdue reviews remain available
The system SHALL consider a card due whenever its next review date is today or earlier, until a review result schedules a future date.

#### Scenario: User misses the scheduled date
- **WHEN** a card is not reviewed on its scheduled date
- **THEN** the card remains in the pending review list on every subsequent day

#### Scenario: Late review uses actual review date
- **WHEN** an overdue card is reviewed after its scheduled date
- **THEN** the next review date is calculated from the day the user actually reviewed it

### Requirement: Early practice preserves the review plan
The system SHALL preserve the review stage and next review date whenever a card is reviewed before its due date, regardless of how the user entered the review screen.

#### Scenario: User reviews a future card
- **WHEN** a user submits either result for a card whose next review date is later than today
- **THEN** the system completes the interaction without modifying the card's schedule or formal review counters

#### Scenario: Card is due or overdue
- **WHEN** a user submits a result for a card whose next review date is today or earlier
- **THEN** the system updates the schedule according to the submitted result

### Requirement: Users can understand the review schedule
The system SHALL provide an unobtrusive explanation of the fixed review intervals and early-review behavior from the review screen.

#### Scenario: User enters review for the first time
- **WHEN** the user opens a review session and has not previously dismissed the explanation
- **THEN** the system displays the review-rules sheet once

#### Scenario: User wants to read the rules again
- **WHEN** the user selects the persistent `复习规则` entry
- **THEN** the system displays the same explanation without interrupting the current card state

### Requirement: Existing cards join the schedule safely
The system SHALL treat active cards without scheduling fields as due for review and SHALL populate their scheduling fields when they are reviewed.

#### Scenario: Legacy card has no next review date
- **WHEN** the home summary encounters an active card without `nextReviewDate`
- **THEN** the card is included in the pending review count and review list

### Requirement: Daily review status is truthful
The system SHALL distinguish an empty library, pending work, completed daily work, and a day with no scheduled work.

#### Scenario: User has no cards
- **WHEN** the active card count is zero
- **THEN** the home page prompts the user to record a card and does not claim review completion

#### Scenario: User has pending reviews
- **WHEN** one or more cards are due
- **THEN** the home page displays the number of pending cards and offers to start review

#### Scenario: User completes all due reviews
- **WHEN** no due cards remain and at least one card was reviewed today
- **THEN** the home page displays `真棒，今日已完成全部复习`

#### Scenario: No review was scheduled today
- **WHEN** active cards exist but no card is due and no card was reviewed today
- **THEN** the home page displays `今日暂无待复习`
