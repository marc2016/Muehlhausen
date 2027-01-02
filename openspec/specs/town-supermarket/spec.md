# town-supermarket Specification

## Purpose

Defines the supermarket at the Ostring in Unna: how it is recognised, what one can buy and how the counters serve.

## Requirements

### Requirement: The supermarket at the Ostring is recognisable

At the Ostring in Unna there SHALL be a supermarket with a car park on its roof, a ramp up to it and a petrol station, laid out as in the aerial image. It SHALL be among the places on the map. Its sign SHALL NOT show the name or the logo of a real business. It SHALL NOT change the number of any building.

#### Scenario: See it from outside

- **WHEN** the player stands in the yard south of the market
- **THEN** they see its sign, the cars on the roof, the ramp and the entrance of glass

#### Scenario: At night

- **WHEN** it is two in the morning, or a Sunday
- **THEN** the windows of the hall are dark

### Requirement: One can shop in the supermarket

The player SHALL be able to walk in and to every shelf. There SHALL be fruit and vegetables, bread, chilled, frozen and dry food, snacks, drinks and goods of the season. Goods that other shops sell SHALL cost the same here.

#### Scenario: Buy from a shelf

- **WHEN** the player buys bananas and has enough Taler
- **THEN** the price is taken off, and the bananas are in the bag

### Requirement: The counters serve food to eat at once

At the counters for hot food and sushi and at the juice press, what the player buys SHALL be in their hand at once.

#### Scenario: Fresh juice

- **WHEN** the player orders orange juice at the press
- **THEN** they hold the glass and can drink it
