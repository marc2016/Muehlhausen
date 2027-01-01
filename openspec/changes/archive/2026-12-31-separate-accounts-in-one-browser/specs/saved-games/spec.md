# saved-games Specification

## ADDED Requirements

### Requirement: A page saves only for its own account

The server SHALL refuse to give or take a game when the page shows another account than the one signed in, and the page SHALL then go on with the account that is signed in.

#### Scenario: Second account in another tab

- **WHEN** a player signs in with a second account in another tab and goes back to the first one
- **THEN** neither game changes, the first tab goes on with the second account, and the game of the first account is there again after signing in with it
