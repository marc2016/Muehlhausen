## ADDED Requirements

### Requirement: Axe

The bag SHALL offer an axe. Next to a tree, four strikes SHALL fell it, and its logs SHALL go into the bag as firewood.

#### Scenario: Fell a tree

- **WHEN** the player strikes a tree four times
- **THEN** it tips over, a stump stays, and there is more firewood in the bag

#### Scenario: No tree

- **WHEN** the player strikes where no tree is
- **THEN** the game says to stand next to a tree

### Requirement: Shovel

The bag SHALL offer a shovel that digs a hole in soft ground. If no treasure lies there, the player SHALL sometimes find a worm.

#### Scenario: Hard ground

- **WHEN** the player digs on a street in summer
- **THEN** the game says that the ground is too hard

### Requirement: Plant

At a hole the player SHALL be able to plant a flower that fits the season, or a tree. It SHALL grow within a day.

#### Scenario: Plant a tree

- **WHEN** the player chooses an apple tree at a hole
- **THEN** the hole is closed, a sprout stands there, and a day later a tree

### Requirement: Clear snow

In winter the shovel SHALL clear snow from paths and streets. Whoever clears the ground in front of a home SHALL be thanked with cocoa.

#### Scenario: In front of a door

- **WHEN** the player has cleared four places in front of a home
- **THEN** the neighbour says thank you, and there is cocoa in the pantry

### Requirement: Bait

If the player has worms, casting the line SHALL use one up, and a fish SHALL then bite in less than half the time.

#### Scenario: Fish with a worm

- **WHEN** the player casts the line with worms in the bag
- **THEN** the game says so, and there is one worm less
