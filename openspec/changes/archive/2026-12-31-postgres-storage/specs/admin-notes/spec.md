# Spec Delta

## MODIFIED Requirements

### Requirement: Notes survive a restart

The server SHALL keep notes in the same database as the saved games.

#### Scenario: Restart

- **WHEN** the server restarts with the same database
- **THEN** all notes are still there
