# saved-games Specification

## Purpose

Defines what the game keeps between visits and how players take it to another device.

## Requirements

### Requirement: Game goes on where it stopped
The game SHALL keep the player's place, finds and errands, also when the server is not reachable. Each account SHALL have its own game, also in the same browser.

#### Scenario: Come back
- **WHEN** a player closes the game and opens it again in the same browser
- **THEN** the player stands where they were, with the same bag and the same errand

#### Scenario: Damaged saved game
- **WHEN** the saved game cannot be read
- **THEN** the game starts from the beginning instead of failing

#### Scenario: Played before without an account
- **WHEN** a player signs in with a new account in a browser that holds a game without one
- **THEN** the account takes over that game, and no other account does

### Requirement: Move to another device
Signing in on another device SHALL bring the same game there. A game with a secret code from before there were accounts SHALL still be loadable into an account.

#### Scenario: Other device
- **WHEN** a player signs in on another device
- **THEN** the game goes on where it was saved last

#### Scenario: Old code
- **WHEN** a player enters the code of an old saved game in the account on the phone
- **THEN** that game replaces the present one of the account

#### Scenario: Unknown code
- **WHEN** the code does not belong to a saved game
- **THEN** the game says so and the current game stays as it is

### Requirement: Server keeps saved games safely
The server SHALL store saved games in a PostgreSQL database so that they survive a restart, SHALL give and take a game only for the account that is signed in, and SHALL limit the size of games and the number of accounts.

#### Scenario: Server restarts
- **WHEN** the server and its database are restarted with the same volume
- **THEN** all saved games are still there

#### Scenario: Too large
- **WHEN** a client sends a saved game above the limit or something that is not a JSON object
- **THEN** the server refuses it and stores nothing

#### Scenario: Not signed in
- **WHEN** a request for a saved game carries no valid session
- **THEN** the server answers 401

### Requirement: Progress of several devices is put together
Progress made on one device SHALL NOT be removed by another device or tab of the same account, also when both were open at the same time. The server SHALL refuse a game that is based on an older version than the stored one and answer with the stored one. While a player plays, news from elsewhere SHALL NOT move them.

#### Scenario: Back at a page that was left open
- **WHEN** the game is open on the computer, the player finds things on the phone and then goes on at the computer
- **THEN** both the finds of the phone and those of the computer are in the bag on both devices

#### Scenario: Same errand on two devices
- **WHEN** an errand is carried on two devices and delivered on one
- **THEN** it counts once, and the other device no longer carries it

#### Scenario: The answer is lost
- **WHEN** a game arrives at the server but the page is closed before the answer
- **THEN** what it holds counts once when the page is opened again

#### Scenario: Page from before the update
- **WHEN** a page saves without naming a version
- **THEN** the server answers 428 and stores nothing

### Requirement: The server refuses to save
When the server refuses a game because the player is no longer signed in, the game SHALL lead back to the sign-in and SHALL keep the game in the browser.

#### Scenario: Session ended
- **WHEN** the game is sent and the player is no longer signed in
- **THEN** the sign-in appears and says why, and after signing in the game goes on with everything that was not sent

### Requirement: A page saves only for its own account
The server SHALL refuse to give or take a game when the page shows another account than the one signed in, and the page SHALL then go on with the account that is signed in.

#### Scenario: Second account in another tab
- **WHEN** a player signs in with a second account in another tab and goes back to the first one
- **THEN** neither game changes, the first tab goes on with the second account, and the game of the first account is there again after signing in with it

### Requirement: Horses stay where they were taken
The saved game SHALL keep on which meadow the player let go of a horse. When two copies of a game are put together, each horse SHALL be where it was taken last. A horse that is led or in a trailer when the game ends SHALL be on its own pasture the next time.

#### Scenario: Play again
- **WHEN** the player let go of a horse on another meadow and opens the game again
- **THEN** the horse grazes there

### Requirement: Loads of trailers are kept
The saved game SHALL keep what the player has in open trailers. When two copies of a game are put together, what was loaded and unloaded in both SHALL count.

#### Scenario: Play again
- **WHEN** the player left firewood in a trailer and opens the game again
- **THEN** the trailer stands in its place with the firewood in it
