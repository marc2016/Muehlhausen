# saved-games Specification

## ADDED Requirements

### Requirement: The server refuses to save

When the server refuses a game because the player is no longer signed in, the game SHALL lead back to the sign-in and SHALL keep the game in the browser.

#### Scenario: Session ended

- **WHEN** the game is sent and the player is no longer signed in
- **THEN** the sign-in appears and says why, and after signing in the game goes on with everything that was not sent
