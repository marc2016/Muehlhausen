## ADDED Requirements

### Requirement: The account is on the phone

For a player who is signed in the app "Konto" SHALL show the whole account menu on the screen of the phone. The button "Konto" in the bag SHALL take out the phone with it.

#### Scenario: Sign out on the phone

- **WHEN** a signed-in player opens "Konto" on the phone
- **THEN** signing out, the mail address, the passkeys, the password and the deletion of the account are on its screen, and the bar at the edge leads back to all apps

#### Scenario: Wrong password

- **WHEN** the player enters a wrong password at the end of the menu
- **THEN** the screen scrolls to the message that says so

#### Scenario: Back to the title

- **WHEN** a signed-in player presses "Zum Titelbild"
- **THEN** the game is saved and the title is shown, and the player is still signed in

#### Scenario: Admin

- **WHEN** an admin opens "Konto"
- **THEN** it leads to the admin menu of the game and to the admin area, and other players do not see the admin menu
