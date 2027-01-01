# Spec Delta

## MODIFIED Requirements

### Requirement: Game starts in the browser

The frontend SHALL deliver the game as a web page that opens with a title scene showing the name "Mühlhausen" as the logo of the game, and the version of the game. When the picture of the logo cannot be loaded, the title scene SHALL show the name as text.

#### Scenario: Open the game

- **WHEN** a player opens the address of the frontend in a current browser
- **THEN** the title scene appears with the wooden sign "Unna Mühlhausen" and the version

#### Scenario: Logo cannot be loaded

- **WHEN** the picture of the logo is missing
- **THEN** the title scene shows the name "Mühlhausen" as text and the game can be started

## ADDED Requirements

### Requirement: Page has an icon

The page SHALL name an icon that shows the mill with its wheel, for the browser tab and for the home screen of a phone.

#### Scenario: Open the page in a tab

- **WHEN** a player opens the game in a browser tab
- **THEN** the tab shows the mill
