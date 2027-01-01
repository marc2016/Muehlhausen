# pub Specification

## Purpose

Defines the pub of the village: where it is, what is sold there, who sits there, and the bowling alley in its cellar.

## Requirements

### Requirement: A pub in the old barn
The timbered barn at Mühlhausener Dorfstraße SHALL be a pub that is always open. It SHALL carry a sign, be shown as a place to be led to, and be entered through its door like a home. The landlord and the guests SHALL be invented.

#### Scenario: Enter the pub
- **WHEN** the player walks into the door below the sign
- **THEN** the pub appears with its bar, a fireplace, tables and the landlord

#### Scenario: Be led to the pub
- **WHEN** the player looks for a place on the map
- **THEN** the pub is one of them

### Requirement: Food and drinks at the bar
At the bar the player SHALL be able to buy beer, malt beer and food for Taler. What is bought SHALL be in hand at once, and it can be eaten or drunk in the pub.

#### Scenario: Buy a pretzel
- **WHEN** the player orders a pretzel at the bar and has enough Taler
- **THEN** the price is taken, the pretzel is in hand and can be eaten

#### Scenario: A child orders
- **WHEN** a player whose figure is a child orders beer
- **THEN** no beer is sold and malt beer is offered instead, which can be bought and drunk

### Requirement: Guests in the pub
Grown-up villagers SHALL sit in the pub, more of them in the evening and before free days, and none in the early morning. All players SHALL see the same guests. Players on the same storey SHALL see each other with their names.

#### Scenario: Saturday evening
- **WHEN** a player enters on a Saturday evening
- **THEN** every seat is taken

#### Scenario: A friend is in the cellar
- **WHEN** one player is at the bar and another one in the cellar
- **THEN** they do not see each other until one takes the stairs

### Requirement: Bowling alley in the cellar
Stairs SHALL lead from the pub to a cellar with two lanes for ninepins. A game SHALL have five throws. The player SHALL choose the direction and then the strength, each by pressing a button at the right moment. After each throw the fallen pins SHALL be told and added up. Walking away SHALL end the game.

#### Scenario: Throw a ball
- **WHEN** the player has chosen direction and strength
- **THEN** the ball rolls, pins fall over and knock over others, and the score is told

#### Scenario: Into the gutter
- **WHEN** the ball leaves the lane before the pins
- **THEN** no pin falls and the game calls it a "Pudel"

#### Scenario: Walk away
- **WHEN** the player walks off during a game
- **THEN** the game ends and the player can move freely
