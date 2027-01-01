## ADDED Requirements

### Requirement: Passers-by have a daily routine

Passers-by SHALL be outside for a reason that fits the time of day: going to work or coming home from it, walking a dog, taking a walk, shopping in the village shop, or visiting somebody. How many are outside SHALL depend on the hour and on whether it is a weekday, a Saturday, or a Sunday or holiday.

#### Scenario: On a weekday morning

- **WHEN** the player walks through the village at seven on a weekday
- **THEN** many people are on their way to work or walk their dogs

#### Scenario: Somebody goes shopping

- **WHEN** a passer-by goes shopping
- **THEN** they walk to the village shop, go in, come out with a bag after a while and carry it home

#### Scenario: Somebody walks the dog

- **WHEN** a passer-by walks a dog
- **THEN** the dog walks beside them on a leash, and the player can pet it while its owner waits

#### Scenario: On a Sunday

- **WHEN** it is a Sunday or a holiday
- **THEN** nobody goes to work, and nobody goes shopping in the afternoon

### Requirement: Nobody is outside late at night

From 23:00 until 5:00 no passers-by SHALL set out, and those who are still outside SHALL go home. While New Year is celebrated, people SHALL stay up.

#### Scenario: Three in the morning

- **WHEN** the player walks through the village at three
- **THEN** they meet no passers-by

#### Scenario: It gets late

- **WHEN** it turns eleven while passers-by are in view
- **THEN** they walk home and go in at their doors

#### Scenario: New Year's Eve

- **WHEN** it is half past midnight on New Year's Day
- **THEN** people are still outside

## MODIFIED Requirements

### Requirement: Passers-by do not appear out of nowhere

After the map has opened, passers-by SHALL appear and disappear only outside the view or through the door of a house or the shop.

#### Scenario: Watch a street

- **WHEN** the player watches a street
- **THEN** people enter and leave the picture only at its edge or through a door

### Requirement: Passers-by greet

A passer-by SHALL stop, turn to the player and greet when the player comes close, and SHALL then walk on. The greeting SHALL fit the time of day, the weather or what the passer-by is doing.

#### Scenario: Meet someone

- **WHEN** the player comes close to a passer-by
- **THEN** a short German greeting appears above the passer-by, who walks on after a few seconds even if the player stays

#### Scenario: Meet someone in the evening

- **WHEN** the player meets passers-by in the evening
- **THEN** some of them say good evening, and none says good morning
