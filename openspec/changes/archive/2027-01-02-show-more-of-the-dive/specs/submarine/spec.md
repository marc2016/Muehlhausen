# submarine

## MODIFIED Requirements

### Requirement: The dive

The dive SHALL be seen from the side, from so far away that the submarine takes up only a small part of the view. The submarine SHALL move in all directions through the water and not through rock. Its air SHALL get less below and be filled at the surface and where air comes out of the ground.

#### Scenario: No air left

- **WHEN** the air is used up
- **THEN** the submarine is back at the surface, and all finds are kept

#### Scenario: Getting out

- **WHEN** the player presses "Aussteigen" where the dive began
- **THEN** they are back at the island

#### Scenario: The view

- **WHEN** the dive is shown on a computer, a tablet or a phone
- **THEN** the view is several times as long as the submarine
