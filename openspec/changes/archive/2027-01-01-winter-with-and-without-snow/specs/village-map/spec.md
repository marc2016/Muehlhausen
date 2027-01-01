## ADDED Requirements

### Requirement: Snow comes and goes in winter

In winter snow SHALL lie in the village for some days, melt for one day, and then stay away for some days. From 23 December to 2 January it SHALL always lie. All players SHALL see the same at the same time. While there is no snow, grass SHALL be pale, trees SHALL be bare, and no snow SHALL lie on roofs, hedges, walls and plants. The lake SHALL stay frozen all winter.

#### Scenario: Two weeks in January

- **WHEN** a player looks into the village every day for two weeks in January
- **THEN** there are days with snow and days without

#### Scenario: Thaw

- **WHEN** the snow melts
- **THEN** patches of snow lie on the grass, while roofs, paths and streets are free

#### Scenario: Christmas

- **WHEN** a player opens the game on Christmas Eve
- **THEN** snow lies on the village

#### Scenario: Skate without snow

- **WHEN** no snow lies in winter
- **THEN** people skate on the frozen lake, and the hut sells hot cocoa

## MODIFIED Requirements

### Requirement: Season follows the date

The village SHALL show the season of the date in the village, which is the current date in Germany unless an admin set another, or the season that an admin chose.

#### Scenario: Play in January

- **WHEN** a player opens the game in January
- **THEN** the village looks wintry, with or without snow, and the place sign says "Winter"

#### Scenario: The season changes during the game

- **WHEN** the first of March begins in Germany while someone plays
- **THEN** the village changes to spring and the player stays in place

#### Scenario: An admin chose the season

- **WHEN** an admin chose summer and a player opens the game in January
- **THEN** the village looks like summer

### Requirement: Snow falls in winter

While snow lies in winter it SHALL snow in the village now and then, with pauses in between, and at other times it SHALL NOT, unless an admin chooses snow. All players SHALL see the same snowfall at the same time. The flakes SHALL be visible on snowy ground at every zoom.

#### Scenario: Play for a while in January

- **WHEN** a player plays for two hours in January while snow lies
- **THEN** it begins to snow and stops again

#### Scenario: Two players meet in the snow

- **WHEN** it snows for one player
- **THEN** it snows as hard for every other player outside

#### Scenario: Walk through the snow

- **WHEN** the player walks while it snows
- **THEN** the flakes fall in the village and do not move along with the player

#### Scenario: Play in July

- **WHEN** a player plays in July and no admin has chosen snow
- **THEN** it does not snow
