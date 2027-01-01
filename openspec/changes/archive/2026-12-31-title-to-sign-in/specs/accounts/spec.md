# Spec Delta

## ADDED Requirements

### Requirement: The title makes room for signing in

When a player starts the game and has to sign in, the logo SHALL slide up and the window for signing in or registering SHALL appear below it. If the screen has no room for both, the logo SHALL leave it while the window is open.

#### Scenario: Start without being signed in

- **WHEN** a player who is not signed in starts the game from the title
- **THEN** the logo slides up and the window for signing in appears below it

#### Scenario: Turn back

- **WHEN** the player closes the window without signing in
- **THEN** the logo slides back to its place and the game can be started again

#### Scenario: Phone held sideways

- **WHEN** the window opens on a screen that is too low for the logo and the window
- **THEN** the logo slides out of view and the window can be used in full
