# snacks Specification

## Purpose

Defines what the player can take in the hand besides the devices: food, drinks and the pumpkin lantern.

## Requirements

### Requirement: Eat out of the hand
The player SHALL be able to take food that needs no cooking out of the bag into the hand and to eat or drink it outdoors on foot, with the button for devices. Others SHALL see it. Afterwards the player SHALL have their breath back, and sprinting SHALL be easier for 30 seconds.

#### Scenario: Eat an apple
- **WHEN** the player holds an apple and presses the button
- **THEN** after some bites there is one apple less, and the hand is empty if it was the last one

#### Scenario: Interrupted
- **WHEN** the player gets into a car while eating
- **THEN** the food is not used up

#### Scenario: Needs cooking
- **WHEN** the player has potatoes
- **THEN** the bag shows them only among the provisions, not as something for the hand

### Requirement: Pumpkin lantern
A pumpkin SHALL be a lantern in the hand that the player can light and blow out, and that shines at night, also for others.

#### Scenario: Halloween
- **WHEN** the player lights the pumpkin at night
- **THEN** the surroundings of the player get brighter

### Requirement: Food in the hand can be recognised
Food and drinks in the hand or at the mouth SHALL be drawn larger than in proportion to the figure, so that one can tell on the map what they are. This SHALL hold for the player, other players and villagers, grown-ups and children.

#### Scenario: A beer in the hand
- **WHEN** a figure stands on the map with a beer in hand
- **THEN** its handle and its foam can be seen
