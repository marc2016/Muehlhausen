# market-restaurant Specification

## Purpose

Defines the large restaurant at the market place of Unna: how it is recognised, what it serves and who comes.

## Requirements

### Requirement: A large restaurant stands at the market place of Unna

The house behind the parasols on the north side of the market place SHALL be a large restaurant, recognisable by its sign, its windows and the parasols in front of it. It SHALL be among the places on the map. Its sign SHALL NOT show the name of a real business.

#### Scenario: Go in

- **WHEN** the player walks into its door
- **THEN** they stand between tables in front of a long bar, and leave through the same door

### Requirement: The restaurant serves from a card

The player SHALL be able to order food and drinks at the bar, and have them in hand at once. Breakfast SHALL be on the card only until noon.

#### Scenario: Order a burger

- **WHEN** the player orders a burger at the bar and has enough Taler
- **THEN** the price is taken off, and the player holds the burger and can eat it

#### Scenario: Breakfast

- **WHEN** the player opens the card at nine in the morning, and again at two in the afternoon
- **THEN** breakfast is on it the first time and not the second time

### Requirement: Guests come at their hours

Guests SHALL sit at the tables, most of them in the evening, and none in the early morning. Everybody SHALL see the same guests.

#### Scenario: Evening

- **WHEN** the player walks in at seven in the evening
- **THEN** most of the tables are taken
