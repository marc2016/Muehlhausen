# father-christmas Specification

## Purpose

Defines when Father Christmas comes, how he flies and how he delivers presents.

## Requirements

### Requirement: Father Christmas flies over the village
On 24 December, by the clock of the village, Father Christmas SHALL cross the view of the player every few minutes in a sleigh drawn by reindeer, with Rudolf and his red nose alone in front. On all other days he SHALL NOT set out.

#### Scenario: Play on Christmas Eve
- **WHEN** someone plays for a few minutes on 24 December
- **THEN** Father Christmas flies through the view with bells and is gone again

#### Scenario: Play in Advent
- **WHEN** someone plays on 10 December
- **THEN** Father Christmas does not come, although the village wears its lights

#### Scenario: Play in summer
- **WHEN** someone plays in July
- **THEN** Father Christmas does not come

### Requirement: Father Christmas delivers presents
On some of his visits Father Christmas SHALL bring a present to a building in view. The roof SHALL decide how he does it.

#### Scenario: Large roof with a chimney
- **WHEN** the roof carries the whole team
- **THEN** he lands on it, walks to the chimney, drops the present in and flies on

#### Scenario: Small roof with a chimney
- **WHEN** the roof is too small to land on
- **THEN** the sleigh hovers above it, and he lets himself down on a rope and puts the present into the chimney

#### Scenario: No chimney
- **WHEN** the building has no chimney
- **THEN** the sleigh hovers above it, and he beams himself in with the present and comes back without it
