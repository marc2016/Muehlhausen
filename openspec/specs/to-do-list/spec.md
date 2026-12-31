# to-do-list Specification

## Purpose

Defines the list of what there is to do in the village now.

## Requirements

### Requirement: List of what there is to do

The game SHALL have a list of the tasks that are open in the village now. The app "Aufgaben" on the phone, its quick button and the key J SHALL open it, and the app and the button SHALL say how many are open. Each task SHALL say what to do and, if it has a place, how far it is.

#### Scenario: Look what there is to do

- **WHEN** a player opens the list
- **THEN** it shows the errands of the villagers and the chores of the season

#### Scenario: Close the list

- **WHEN** the player taps beside the phone, or presses J or Escape
- **THEN** the list closes and the game goes on

### Requirement: Tasks come and go

Chores SHALL turn up and go away with the time, the same for all players. A task SHALL leave the open ones as soon as it is done, by whomever, or has solved itself. It SHALL then be shown as solved for two minutes.

#### Scenario: Somebody else was faster

- **WHEN** nobody clears the snow in front of a door for 40 minutes
- **THEN** that task is over, and there is one for another door

#### Scenario: Do a chore

- **WHEN** a player clears four places in front of that door
- **THEN** the task is struck through and disappears later

### Requirement: Be led to a task

A task with a place SHALL have a button that closes the list and leads the player there by the navigation.

#### Scenario: Go to a task

- **WHEN** the player chooses "Hinführen"
- **THEN** the signpost names the task and the way is marked on the ground

### Requirement: Give up a job

A task that is a job the player has taken on SHALL have a button that ends it. It SHALL NOT be shown as solved then.

#### Scenario: Give up

- **WHEN** the player chooses "Abbrechen"
- **THEN** the job ends and leaves the list
