# flowers Specification

## Purpose

Defines how players pick flowers and bind them into a bouquet.

## Requirements

### Requirement: Pick flowers
On foot, the player SHALL be able to pick a blooming flower within reach with a button on the screen or the key E. It SHALL disappear for this player and go into the bag, and SHALL bloom again after one day.

#### Scenario: Pick a poppy
- **WHEN** a player stands at a poppy and presses the button "Pflücken"
- **THEN** the poppy is gone, the game names it, and the bag counts it

#### Scenario: Come back the next day
- **WHEN** the player comes to the same place more than a day later in the same season
- **THEN** the flower blooms there again

### Requirement: Bind a bouquet
With at least five flowers the bag SHALL offer to bind a bouquet of up to twelve, mixed from the kinds that were picked. The figure SHALL then hold it, and it SHALL show these flowers to the player and to others.

#### Scenario: Bind
- **WHEN** a player with three poppies and two cornflowers binds a bouquet
- **THEN** the figure holds a bouquet of three poppies and two cornflowers, and no loose flowers are left

#### Scenario: Too few
- **WHEN** the player has picked three flowers
- **THEN** the bag says that two more are needed

#### Scenario: Bind again
- **WHEN** the player has picked more flowers since and binds again
- **THEN** the new bouquet is made from the old one and the new flowers, and what does not fit stays in the bag
