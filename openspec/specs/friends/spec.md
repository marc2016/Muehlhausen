# friends Specification

## Purpose

Defines the list of friends in the phone and how the player finds them in the village.

## Requirements

### Requirement: Players keep a list of friends

The phone SHALL have an app "Kontakte" with the player's friends. Players with an account SHALL be able to add others who are in the village to it and to take them off again. The server SHALL keep the list for the account, SHALL refuse the player's own account and accounts that are not in the village, and SHALL take at most 100. The other player SHALL NOT need to agree. The server SHALL tell the player which friends have added them, too.

#### Scenario: Add somebody
- **WHEN** a player taps "Dazu" beside another player in the village
- **THEN** that one is among the friends, also after signing in on another device

#### Scenario: Take somebody off
- **WHEN** a player taps the name of a friend and then "Entfernen"
- **THEN** that one is no longer among the friends

#### Scenario: Deleted account
- **WHEN** the account of a friend is deleted
- **THEN** it is no longer on any list

#### Scenario: Added by both
- **WHEN** two players have added each other
- **THEN** the list that the server sends to each says so

### Requirement: The list says where friends are

The list SHALL show for each friend their face, their nickname and, while they are in the village, how far away they are and what they drive or which place or street they are at. It SHALL say who is not in the village, and SHALL stay current while it is open. Friends in the village SHALL come first, the nearest at the top; while the list is open, its order SHALL only change when somebody comes, leaves, is added or is taken off.

#### Scenario: A friend drives
- **WHEN** a friend drives a tractor 350 metres away
- **THEN** the list says "350 m · fährt Traktor"

#### Scenario: A friend rides along
- **WHEN** a friend sits in the vehicle that Kalle drives
- **THEN** the list says "fährt bei Kalle mit" after the distance

#### Scenario: A friend leaves
- **WHEN** a friend leaves the game while the list is open
- **THEN** the list says "nicht im Dorf" without being opened again

### Requirement: The player is led to a friend

The list SHALL have a button that leads the player to a friend in the village, and the way SHALL follow the friend. When the friend leaves, the game SHALL say so and stop.

#### Scenario: The friend walks on
- **WHEN** a player is led to a friend who walks away
- **THEN** the way ends where the friend is now

### Requirement: The maps show friends

The maps SHALL show friends in another colour than other players, and the large map SHALL show their nicknames. A friend touched on the large map SHALL be offered as the goal.

#### Scenario: Open the map
- **WHEN** a friend is in the village and the player opens the map
- **THEN** the friend's nickname stands above their mark
