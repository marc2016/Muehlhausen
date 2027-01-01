## MODIFIED Requirements

### Requirement: Numbers say what waits

An app SHALL show how many tasks are open or messages were missed. The button of the phone SHALL show how many notifications the player has not seen.

#### Scenario: Two messages and three tasks

- **WHEN** two messages were missed and three tasks are open since the start
- **THEN** the apps show 2 and 3, and the button of the phone shows 2

## ADDED Requirements

### Requirement: The phone tells what is new

The game SHALL tell the player of new messages in the chat, of friends who come into the village, of a called vehicle that is there, of Taler from admins and of new tasks. A notification SHALL slide out of the button of the phone for some seconds, one at a time, with up to two buttons to act on it at once. At a computer the keys 4 and 5 SHALL press them. It SHALL NOT cover the player or the controller, and SHALL wait while something covers it. Tapping its text SHALL open the app it belongs to.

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

### Requirement: Notifications can be read later

The first screen of the phone SHALL lead to a list of the last notifications with their times, the unseen ones first. The list SHALL only be kept while the game is open. Opening it, or the app a notification belongs to, SHALL mark them as seen.

#### Scenario: Missed

- **WHEN** a player has missed three notifications and takes out the phone
- **THEN** it says that there are three, and a tap shows them

### Requirement: Players choose what the phone tells

In the options players SHALL choose for each topic whether its notifications are shown, only counted or left out. At first new tasks SHALL only be counted and everything else shown. The browser SHALL remember the choice.

#### Scenario: Only count the chat

- **WHEN** a player chooses "Zahl" for the chat and somebody writes
- **THEN** the button of the phone shows the number, and nothing appears over the map
