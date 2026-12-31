## ADDED Requirements

### Requirement: Chainsaw

The bag SHALL offer a chainsaw. While its button is held, a tree within reach SHALL fall after one second, and its logs SHALL go into the bag as firewood. A click on a button that cannot be held SHALL saw until the tree is through.

#### Scenario: One tree after the other

- **WHEN** the player holds the button and walks from one tree to the next
- **THEN** each of them falls after one second within reach

#### Scenario: Let go too early

- **WHEN** the player lets go before the tree is through
- **THEN** the tree stays, and the game says to hold the button

#### Scenario: No tree

- **WHEN** the player starts the saw where nothing can be sawn
- **THEN** the game says to stand next to a tree

### Requirement: Saw up a trunk

After felling with the chainsaw the trunk SHALL lie beside the stump. Sawing it up SHALL give as much firewood as the felling did and leave sawdust.

#### Scenario: Twice the wood

- **WHEN** the player fells a tree with the saw and saws up its trunk
- **THEN** there are twelve more pieces of firewood in the bag, if there is room

### Requirement: Helmet for sawing

While the chainsaw runs, the figure SHALL wear a helmet with ear muffs and a visor, for all players to see.

#### Scenario: Stop sawing

- **WHEN** the player lets go of the button
- **THEN** the figure wears what it wore before
