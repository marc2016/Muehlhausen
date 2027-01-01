## ADDED Requirements

### Requirement: The figure can be a child

The builder SHALL let the player choose whether the figure is a grown-up or a child. A child SHALL be smaller, SHALL have all the other choices except a beard, and SHALL be seen as a child by all players, on foot, on wheels and in the water. Figures from before SHALL be grown-ups.

#### Scenario: Build a child

- **WHEN** a player chooses "Kind"
- **THEN** the figure gets smaller at once, and the choices for the beard are hidden

#### Scenario: Grown-up again

- **WHEN** a player with a beard chooses "Kind" and then "Erwachsen"
- **THEN** the figure has the beard again

#### Scenario: Beer

- **WHEN** a player whose figure is a child wants to drink a beer
- **THEN** the game says that beer is only for grown-ups, and the beer stays
