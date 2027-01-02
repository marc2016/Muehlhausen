# farm-animals Specification

## Purpose

Defines what players do for the cows and hens of the dairy farm and what they get for it.

## Requirements

### Requirement: Cows give milk

Every day the player SHALL be able to feed each cow at the rails of the barn of the dairy farm and at the alley of the large cowshed in the north and, once it was fed, milk it. A milked cow SHALL put one milk into the bag.

#### Scenario: Milk a cow

- **WHEN** the player feeds a cow, chooses "Melken" and waits until the bucket is full
- **THEN** there is one more milk in the bag, and this cow gives none until the next day

#### Scenario: Walk away too early

- **WHEN** the player walks away while the bucket fills
- **THEN** there is no milk, and the cow can be milked again

#### Scenario: The same place in the other barn

- **WHEN** the player has milked a cow at the dairy farm
- **THEN** every cow in the large cowshed can still be fed and milked that day

### Requirement: Hens lay eggs

A hen house SHALL stand at the dairy farm beside the beer garden, and a small one at the farm in Uelzen, with hens around them by day. Three eggs SHALL lie in the nest every day, and three more once the player has strewn grain.

#### Scenario: Feed the hens

- **WHEN** the player strews grain
- **THEN** the hens come and peck, and three more eggs can be taken that day

### Requirement: Every player has an own day at the farm

What was done for the animals SHALL be kept in the saved game and SHALL count for this player and this day only.

#### Scenario: Another player was there first

- **WHEN** another player has milked all cows today
- **THEN** this player can still feed and milk them

### Requirement: The hens of the dairy farm have a run

Around the hen house of the dairy farm SHALL lie a fenced run with an open gate. Its hens SHALL stay in the run, and players on foot SHALL be able to walk into it and strew grain there.

#### Scenario: Walk into the run

- **WHEN** the player walks through the gate and comes close to the hens
- **THEN** the hens run aside and stay behind the fence

#### Scenario: At night

- **WHEN** it is dark
- **THEN** no hens are outside
