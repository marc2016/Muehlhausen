## MODIFIED Requirements

### Requirement: The phone tells what is new

The game SHALL tell the player of new messages in the chat, of friends who come into the village, of a called vehicle that is there, of Taler from admins, of rain, snow or a thunderstorm that begins in some minutes, and of new tasks. A notification SHALL slide out of the button of the phone for some seconds, one at a time, with up to two buttons to act on it at once. At a computer the keys 4 and 5 SHALL press them. It SHALL NOT cover the player or the controller, and SHALL wait while something covers it. Tapping its text SHALL open the app it belongs to.

#### Scenario: A called car is there

- **WHEN** a called car has parked 60 metres away
- **THEN** a notification says so, and its button "Hinführen" leads the player there

#### Scenario: A friend comes

- **WHEN** a friend comes into the village
- **THEN** a notification offers to lead the player to them or to write

#### Scenario: A friend loses the connection

- **WHEN** a friend is gone for some seconds and comes back
- **THEN** there is no notification

#### Scenario: No longer true

- **WHEN** the player gets into the called car, or a task is over
- **THEN** its notification is gone, also from the list

#### Scenario: A thunderstorm comes

- **WHEN** a thunderstorm begins in ten minutes
- **THEN** a notification says so once, and it is gone when the thunderstorm is there
