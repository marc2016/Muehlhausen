## ADDED Requirements

### Requirement: The admin area inside the game

Admins and moderators SHALL be able to open the admin area over the running game from the account on the phone, and admins also from the admin menu of the game. The game SHALL go on below it, and closing it SHALL lead back to where the player was.

#### Scenario: Open and close it

- **WHEN** an admin presses "Admin-Bereich" in the game and then "Zurück zum Spiel" or Escape
- **THEN** the admin area appears and goes away again without the game being loaded anew

#### Scenario: Link to the game

- **WHEN** an admin presses "Zum Spiel" within the admin area that is open in the game
- **THEN** it closes, and no second game starts

#### Scenario: Players

- **WHEN** a player who is neither admin nor moderator opens the account
- **THEN** there is no way to the admin area
