# passers-by Specification

## Purpose

Defines where people who are not players walk through the village and how they behave towards the player.

## Requirements

### Requirement: Passers-by walk through the village
While the player is among the houses, invented people SHALL walk along the streets nearby, on the pavement where there is one and otherwise at the side of the street. They SHALL use the roadway only to cross it or to get past something that blocks the pavement, and SHALL NOT stop on it to greet.

#### Scenario: Stand at a village street
- **WHEN** the player stands at a street among houses for a while
- **THEN** people come past, and they walk at the side of the street

#### Scenario: Leave the village
- **WHEN** the player is in the fields, far from any house
- **THEN** no new passers-by appear there

#### Scenario: Walk along a street with a pavement
- **WHEN** a passer-by goes along a street with a pavement and passes a lamp
- **THEN** they walk around the lamp and stay off the middle of the roadway

#### Scenario: Cross a street
- **WHEN** a passer-by has to get to the other side
- **THEN** they cross without walking along the roadway, on a zebra crossing if one is near

### Requirement: Passers-by greet
A passer-by SHALL stop, turn to the player and greet when the player comes close, and SHALL then walk on.

#### Scenario: Meet someone
- **WHEN** the player comes close to a passer-by
- **THEN** a short German greeting appears above the passer-by, who walks on after a few seconds even if the player stays

### Requirement: Passers-by do not appear out of nowhere
After the map has opened, passers-by SHALL appear and disappear only outside the view.

#### Scenario: Watch a street
- **WHEN** the player watches a street
- **THEN** people enter and leave the picture only at its edge

### Requirement: Passers-by react to cars
Passers-by SHALL get out of the way of a car that comes towards them, and a car SHALL NOT drive through them.

#### Scenario: Drive towards someone
- **WHEN** a car drives towards a passer-by
- **THEN** the passer-by leaps to the side, says something about it and walks on after the car has passed

#### Scenario: Someone cannot get away
- **WHEN** a passer-by has no room to get out of the way
- **THEN** the car stops in front of them and can drive back

### Requirement: Passers-by dress for the season and the weather
Passers-by SHALL wear clothes that fit the season. When it rains, some SHALL open umbrellas of different kinds, one after the other, and some who set out in the rain SHALL wear raincoats. In a thunderstorm they SHALL hurry, and fewer SHALL be outside.

#### Scenario: Summer and winter
- **WHEN** a player meets passers-by in July and again in January
- **THEN** they wear T-shirts and light clothes in July, and warm jackets, caps and gloves in January

#### Scenario: It begins to rain
- **WHEN** rain begins while passers-by are in view
- **THEN** several of them open an umbrella, and they close it again after the rain

#### Scenario: Thunderstorm
- **WHEN** a thunderstorm comes up
- **THEN** the people walk faster, and the wind turns some umbrellas inside out

### Requirement: Passers-by do not slow down the game
However many passers-by there are, at most one of them SHALL look for a way in each frame.

#### Scenario: Several need a new way
- **WHEN** several passers-by need a new way at the same time
- **THEN** they look for it one after the other, in different frames

### Requirement: Children are out by day

While it is light, some of the passers-by SHALL be children, who are smaller, a little quicker and greet in their own words. They SHALL dress for the season and the weather. They SHALL NOT drive, ride buses alone or be called to help.

#### Scenario: Meet a child

- **WHEN** the player walks along the streets by day for a while
- **THEN** children come past, and one who is close greets

#### Scenario: Evening

- **WHEN** it gets dark
- **THEN** no new children come, and those out of view have gone home
