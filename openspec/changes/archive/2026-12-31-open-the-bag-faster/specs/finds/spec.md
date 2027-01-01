# Spec Delta

## MODIFIED Requirements

### Requirement: Bag

The player SHALL be able to open a bag that shows what they carry, how many Taler they have, which kinds of things they have found and how many of each, and how many errands they have done.

#### Scenario: Open the bag

- **WHEN** the player presses the button of the bag or one of the keys Q and I
- **THEN** the bag opens, and kinds not found yet are shown as unknown

#### Scenario: Close the bag

- **WHEN** the player presses the button or the key again or Escape, or clicks or taps beside the bag
- **THEN** the bag closes and the game goes on
