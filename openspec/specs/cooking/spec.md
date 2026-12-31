# cooking Specification

## Purpose

Defines the pantry in the bag and the dishes made over the campfire and on the camping stove.

## Requirements

### Requirement: Pantry

The bag SHALL show the food the player has. The pantry SHALL be kept with the saved game. Food bought in the village shop and a fish caught with the rod SHALL go into the pantry.

#### Scenario: Buy food

- **WHEN** the player buys milk in the village shop
- **THEN** the bag shows one more milk

#### Scenario: Pitch with an empty pantry

- **WHEN** the player pitches a tent and has no food
- **THEN** the pantry stays empty, and the game says that the village shop sells food

### Requirement: Choose a dish

At a burning fire and at a camping stove the player SHALL see all dishes that can be made there, and for those that cannot be made now, what is missing. The list SHALL fit on every phone or scroll, and every entry SHALL be large enough for a thumb.

#### Scenario: Something is missing

- **WHEN** the player has no eggs
- **THEN** the fried egg cannot be chosen and says that eggs are missing

### Requirement: Roast over the fire

A dish over the fire SHALL turn brown while the player holds the button. Letting go before it is brown SHALL only pause; letting go while it is golden brown SHALL make it perfect; later it SHALL be burnt. The ingredients SHALL be used up when the dish is done and not when it is cancelled.

#### Scenario: Perfect marshmallow

- **WHEN** the player lets go while the mark is in the golden part
- **THEN** the marshmallow is perfect and gets eaten

#### Scenario: Burnt

- **WHEN** the player never lets go
- **THEN** the food burns and does no good

### Requirement: Cook on the stove

A dish chosen at the stove SHALL be ready after a few seconds, during which steam rises.

#### Scenario: Cocoa

- **WHEN** the player chooses cocoa and has milk and cocoa
- **THEN** it is ready after a few seconds, and one of each is used up

### Requirement: Food does good

Eating a dish that is not burnt SHALL fill up the stamina and make sprinting use up half as much for two minutes.

#### Scenario: Sprint after eating

- **WHEN** the player eats and sprints
- **THEN** the stamina lasts twice as long
