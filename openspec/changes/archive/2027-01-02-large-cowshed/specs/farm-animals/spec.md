## MODIFIED Requirements

### Requirement: Cows give milk

Every day the player SHALL be able to feed each cow at the rails of the barn of the dairy farm and at the alley of the large cowshed in the north and, once it was fed, milk it. A milked cow SHALL put one milk into the bag.

#### Scenario: Milk a cow

- **WHEN** the player feeds a cow, chooses "Melken" and waits until the bucket is full
- **THEN** there is one more milk in the bag, and this cow gives none until the next day

#### Scenario: Walk away too early

- **WHEN** the player walks away while the bucket fills
- **THEN** there is no milk, and the cow can be milked again

#### Scenario: The same place in the other barn

- **WHEN** the player has milked a cow at the dairy farm
- **THEN** every cow in the large cowshed can still be fed and milked that day
