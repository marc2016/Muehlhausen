# swimming Specification

## Purpose

Players can swim in the lake.

## Requirements

### Requirement: Players swim in the lake
Outside winter, a player on foot SHALL be able to go into the lake from the shore and from the jetty. They SHALL wade near the shore and swim further out, slower than they walk, and sprinting SHALL make them faster. They SHALL get out at the shore and at the jetty. Streams, ponds and the frozen lake SHALL NOT be swum in, and vehicles SHALL stay out of the lake as before.

#### Scenario: Swim from the jetty
- **WHEN** it is summer and the player walks off the side of the jetty
- **THEN** the water splashes and the player swims

#### Scenario: Back ashore
- **WHEN** a swimming player reaches the shore
- **THEN** they wade out and walk on

#### Scenario: Winter
- **WHEN** it is winter and the player goes onto the lake
- **THEN** they walk on the ice

### Requirement: Swimmers can be recognised
The player and the other players in the water SHALL be shown swimming, with only what is above the water in view.

#### Scenario: Another player swims
- **WHEN** another player swims in view
- **THEN** they are seen swimming, not walking on the water

### Requirement: Hands are not free in the water
While in the water a player SHALL NOT jump, hold a device or set up a camp. Trying to use a device SHALL tell them to swim ashore first.

#### Scenario: Use the fishing rod while swimming
- **WHEN** a swimming player has chosen the fishing rod and presses its key
- **THEN** a message says that this does not work while swimming

### Requirement: Swimmers find their way
A game saved in the water SHALL go on there, and the navigation SHALL lead a swimmer ashore. It SHALL NOT lead somebody on land through the lake.

#### Scenario: Ask for the way while swimming
- **WHEN** a swimming player chooses a goal in the village
- **THEN** the way leads to the shore and on to the goal
