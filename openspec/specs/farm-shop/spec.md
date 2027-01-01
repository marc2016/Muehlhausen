# farm-shop Specification

## Purpose

Defines the small shop of the dairy farm: how it is recognised and what it sells.

## Requirements

### Requirement: The dairy farm has a shop

The low building in front of the farmhouse of the dairy farm SHALL be recognisable as a farm shop from outside, and the player SHALL be able to walk in through its door. It SHALL be among the places on the map. Building it SHALL NOT change the number of any building.

#### Scenario: Go in

- **WHEN** the player walks into the door of the farm shop
- **THEN** they stand in the shop between its shelves, and leave it through the same door

### Requirement: The farm shop sells what the farm gives

Its shelves SHALL sell fruit and vegetables, milk, eggs, cheese, sausages, ice cream, bread, flour and apple juice, and strawberries, plums and pumpkins while they are in season. What the village shop sells too SHALL cost the same in both.

#### Scenario: Buy ice cream

- **WHEN** the player buys ice cream at the fridge and has enough Taler
- **THEN** the price is taken off, and the ice cream is in the bag and can be eaten

#### Scenario: Pumpkins in October

- **WHEN** the player comes to the crates in October
- **THEN** there are pumpkins too
