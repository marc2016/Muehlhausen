# calling-services Specification Delta

## ADDED Requirements

### Requirement: Players call the fire brigade, the police and craftspeople

Under "Dienste" in the app "Rufen" the fire brigade, the police and the craftspeople SHALL always be listed, each with what has happened nearest to the player. Within 20 metres of the place players SHALL be able to call them, which costs nothing. Further away the button to call SHALL be greyed out, and the app SHALL say how far it is and lead there. A call can be taken back until the vehicle is in view.

#### Scenario: Beside a fire

- **WHEN** a player beside a burning bin taps "Rufen" at the fire brigade
- **THEN** the app says that the fire engine is coming and how far it still has to go

#### Scenario: Further away

- **WHEN** the nearest place is further away than 20 metres
- **THEN** "Rufen" is greyed out, and "Hin" leads to the place

#### Scenario: No vehicle is free

- **WHEN** somebody uses the vehicle or it stands in view
- **THEN** the app says so, and "Rufen" is greyed out

### Requirement: Those who were called do the work

The vehicle SHALL come along the streets from out of view. Somebody SHALL get out, walk to the place, do the work, get in again and drive on. The player SHALL get 2 Taler once it is done.

#### Scenario: The fire brigade puts out a fire

- **WHEN** the fire engine has stopped
- **THEN** a firefighter walks up, puts out the fire with the hose, and the player is thanked and gets 2 Taler

#### Scenario: The player takes over

- **WHEN** the player takes on the same place as a job after calling
- **THEN** those who were called leave it to the player, who is paid for the job only

## MODIFIED Requirements

### Requirement: Players report blocked gullies

Under "Dienste" in the app "Rufen" players SHALL be able to report the nearest blocked gully if it is within 20 metres. Further away the button to report SHALL be greyed out, and the app SHALL say how far it is and lead there. Calling SHALL cost nothing. There SHALL be one report at a time, and it can be called off until the sweeper is in view.

#### Scenario: Report a gully

- **WHEN** a player beside a blocked gully taps "Melden"
- **THEN** the app says that the sweeper is coming and how far it still has to go

#### Scenario: Too far away

- **WHEN** the nearest blocked gully is further away
- **THEN** the app says how far it is, "Melden" is greyed out, and "Hin" leads there

#### Scenario: No sweeper is free

- **WHEN** somebody else uses the sweeper
- **THEN** the app says so, and "Melden" is greyed out
