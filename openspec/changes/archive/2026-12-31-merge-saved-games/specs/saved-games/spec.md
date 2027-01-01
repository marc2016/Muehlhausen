# saved-games Specification

## ADDED Requirements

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
