# calling-services

## ADDED Requirements

### Requirement: A taxi can be called

Under "Dienste" in the app "Rufen" players SHALL be able to call a taxi, one at a time. It SHALL come along the streets from out of view and wait beside the player. It SHALL be possible to call it off until it is in view.

#### Scenario: The taxi comes

- **WHEN** a player has called a taxi
- **THEN** it stops at the street near them, and they can ride along or drive it

#### Scenario: Nobody gets in

- **WHEN** nobody gets into the taxi, and the player goes away or five minutes pass
- **THEN** it drives on
