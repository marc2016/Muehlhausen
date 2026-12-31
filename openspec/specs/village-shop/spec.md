# village-shop Specification

## Purpose

Defines the village shop, what it sells, and how players earn the Taler to pay for it.

## Requirements

### Requirement: Shop in the village

The house at Bruchstraße 1 SHALL be recognisable as a shop from outside, and the player SHALL be able to walk in through its door and around between counter, fridge, shelves and crates.

#### Scenario: Go shopping

- **WHEN** the player walks into the door of the shop
- **THEN** they stand in the shop, and leave it through the same door

### Requirement: Buy at the shelves

In front of a shelf the player SHALL be able to see its goods with their prices and buy them. The goods of a shelf SHALL fit on every phone without scrolling. Walking away SHALL close the list.

#### Scenario: Buy food

- **WHEN** the player buys milk and has enough Taler
- **THEN** the price is taken off, and the milk is in the pantry

#### Scenario: Not enough Taler

- **WHEN** something costs more than the player has
- **THEN** it cannot be bought

#### Scenario: Gear is bought once

- **WHEN** the player already has a tent
- **THEN** the shop does not sell them another

### Requirement: Earn Taler

A player SHALL get 10 Taler for an errand, 2 for a find and 1 for a deposit bottle. Errands and finds from before the shop SHALL count. What was bought SHALL be kept with the saved game.

#### Scenario: Deliver an errand

- **WHEN** the player delivers an errand
- **THEN** they have 10 Taler more, and the game says so

### Requirement: Deposit bottles

Every day 20 deposit bottles SHALL lie in the village at new places that can be reached on foot, the same for all, and every player SHALL find each of them for themselves.

#### Scenario: The next day

- **WHEN** a player has picked up a bottle and comes back the next day
- **THEN** 20 bottles lie at other places
