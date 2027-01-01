## ADDED Requirements

### Requirement: Name tags are reused

The name above a player SHALL be kept while the player is out of view, and the width of a name SHALL be measured only once, so that a player who comes into view costs no layout of the page.

#### Scenario: A friend at the edge of the view

- **WHEN** another player leaves the view and comes back
- **THEN** the name is shown again without a new tag and without measuring it
