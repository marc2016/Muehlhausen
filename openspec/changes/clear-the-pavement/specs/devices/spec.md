## ADDED Requirements

### Requirement: Snow shovel

The bag SHALL offer a red snow shovel. While its button is held in winter, the player SHALL walk more slowly and clear a lane on pavements and streets. Whoever clears the ground in front of a home SHALL be thanked with cocoa, as with the ordinary shovel.

#### Scenario: Push a lane

- **WHEN** the player holds the button and walks along a pavement in winter
- **THEN** a lane without snow lies behind them, with heaps beside it

#### Scenario: No snow

- **WHEN** the player uses the snow shovel in summer
- **THEN** the game says that there is no snow

### Requirement: Bucket of grit

The bag SHALL offer a bucket of grit, which never runs out. While its button is held in winter, the player SHALL strew grit on pavements and streets. Whoever grits three places in front of a home SHALL get three Taler from the neighbour.

#### Scenario: Grit in front of a door

- **WHEN** the player has gritted three places in front of a home
- **THEN** the neighbour comes out and says thank you, and the player has three more Taler

### Requirement: Snowman

With the snow shovel in hand and three heaps of snow nearby, the player SHALL be able to build a snowman, which uses them up.

#### Scenario: Build one

- **WHEN** the player chooses "Schneemann bauen" next to three heaps
- **THEN** the heaps are gone and a snowman stands there
