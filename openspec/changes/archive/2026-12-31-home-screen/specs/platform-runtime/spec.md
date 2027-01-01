# Spec Delta

## ADDED Requirements

### Requirement: Game can be put on the home screen

The frontend SHALL deliver a web app manifest with name, colours and icons, also for round icons. Opened from the home screen, the game SHALL run without the bars of the browser.

#### Scenario: Open from the home screen

- **WHEN** a player puts the game on the home screen of a phone and opens it there
- **THEN** it has the mill as its icon and the name "Mühlhausen", and shows no address bar

### Requirement: Sign-in window is completely visible

The window for signing in SHALL stand below the logo. If both do not fit, the logo SHALL leave the screen for as long, and the window SHALL be completely visible.

#### Scenario: Sign in on a phone held sideways

- **WHEN** a player taps to play and holds the phone sideways
- **THEN** the whole window with all fields is on the screen
