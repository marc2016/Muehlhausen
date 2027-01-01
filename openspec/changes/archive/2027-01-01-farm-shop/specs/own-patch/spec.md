## REMOVED Requirements

### Requirement: A stall buys what the farm gives

**Reason**: The stall gave way to the farm shop.
**Migration**: The counter of the farm shop buys the same things for the same Taler.

## ADDED Requirements

### Requirement: The farm shop buys what the farm gives

The counter of the farm shop at the dairy farm SHALL buy vegetables, eggs and milk, piece by piece or all at once. It SHALL never pay more than the village shop asks.

#### Scenario: Sell everything

- **WHEN** the player chooses "Alles verkaufen" at the counter
- **THEN** all of it is gone from the bag and the Taler are added
