## MODIFIED Requirements

### Requirement: Buy at the shelves

In front of a shelf the player SHALL be able to see its goods with their prices on the phone and buy them. Walking away SHALL close the list.

#### Scenario: Buy food

- **WHEN** the player buys milk and has enough Taler
- **THEN** the price is taken off, and the milk is in the pantry

#### Scenario: Not enough Taler

- **WHEN** something costs more than the player has
- **THEN** it cannot be bought

#### Scenario: Gear is bought once

- **WHEN** the player already has a tent
- **THEN** the shop does not sell them another
