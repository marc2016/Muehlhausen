# brewing Specification

## Purpose

Defines how players brew beer, from the ingredients to what is done with it.

## ADDED Requirements

### Requirement: Ingredients
Players SHALL get barley and wheat from ripe corn in summer, hops from the poles beside the brewery in summer and autumn, and water from the springs. A place that was just harvested SHALL need some minutes before it gives something again. Everything SHALL also be for sale in the village shop all year.

#### Scenario: Harvest grain
- **WHEN** the player stands in ripe corn in summer and uses the button
- **THEN** they have one more barley and one more wheat

#### Scenario: Winter
- **WHEN** the player stands at the hop poles in winter
- **THEN** there is nothing to pick

### Requirement: Places to brew
Players SHALL be able to brew in the brewery, and with a kettle at their own burning campfire. The brewery SHALL give more beer for twice the ingredients. For a beer that cannot be brewed now the list SHALL say what is missing.

#### Scenario: Without a kettle
- **WHEN** the player stands at their fire and has no kettle
- **THEN** brewing is not offered there

#### Scenario: Something is missing
- **WHEN** the player has no hops
- **THEN** lager cannot be chosen and says that hops are missing

### Requirement: Brew by hand
While the player holds the button the kettle SHALL become hotter, and else cooler. After that the hops SHALL be added at the right moment, except for malt beer. The better both go, the more beer there SHALL be. The ingredients SHALL be used up when the beer is in the cask and not when brewing is cancelled.

#### Scenario: Well brewed
- **WHEN** the heat stays in the green part and the hops are added in time
- **THEN** the cask holds the largest amount

#### Scenario: Walk away
- **WHEN** the player walks away from the kettle
- **THEN** brewing ends and no ingredient is used up

### Requirement: Ferment
Beer SHALL ferment for three hours, also while nobody plays, and then be ready to be tapped. A player SHALL be able to have one cask at the camp and three in the brewery.

#### Scenario: Come back later
- **WHEN** the player comes back after three hours
- **THEN** they can tap the beer, and it is in the bag

#### Scenario: No room
- **WHEN** three casks of the player are in the brewery
- **THEN** the game says that one has to be tapped first

### Requirement: Give beer away
A player SHALL be able to put a beer down, outdoors and on the counter of the brewery. All SHALL see it, and whoever takes it first SHALL have it.

#### Scenario: A friend takes it
- **WHEN** a player puts a beer down and another one takes it
- **THEN** it is gone for all and in the bag of the other

### Requirement: Say cheers
Whoever drinks a beer beside another player who also holds one SHALL be greeted with cheers.

#### Scenario: Two with beer
- **WHEN** two players stand together with a beer in hand and one drinks
- **THEN** the game says cheers with the name of the other
