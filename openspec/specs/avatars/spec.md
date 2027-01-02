# avatars Specification

## Purpose

Defines how players build their own figure, where it is kept and who sees it.

## Requirements

### Requirement: Players build their own figure
The game SHALL let a signed-in player without an avatar build one before the map opens: skin, eyes, beard and its colour, glasses, a mark in the face, hair, clothes, hat, earrings and scarf. It SHALL show the figure from all sides with every choice at once.

#### Scenario: New account
- **WHEN** somebody has registered
- **THEN** the builder opens, and after "Fertig" the game starts with that figure

#### Scenario: Not now
- **WHEN** a player puts it off
- **THEN** the game starts with the usual figure, and the builder opens again at the next visit

#### Scenario: Random figure
- **WHEN** a player presses the button for a random figure
- **THEN** the figure changes, and every part of it can still be changed

#### Scenario: Small phone
- **WHEN** the builder is open on a phone, upright or sideways
- **THEN** the figure and the buttons to finish are in view without scrolling

#### Scenario: Colour of the beard
- **WHEN** a player has chosen a beard
- **THEN** its colour can be chosen, and without a choice it is that of the hair

### Requirement: The figure stays
The server SHALL keep one avatar for each account and SHALL delete it with the account. The game SHALL show it on every device, on foot, in houses and in vehicles. Without a server the browser SHALL keep it.

#### Scenario: Another device
- **WHEN** a player signs in on another device
- **THEN** they have the same figure and are not asked again

#### Scenario: Unusable avatar
- **WHEN** a client sends something that is no avatar
- **THEN** the server refuses it with 400 and keeps the former one

### Requirement: The figure can be changed
The game SHALL offer the builder on the phone.

#### Scenario: Change in the game
- **WHEN** a player changes the figure while others are online
- **THEN** the player and all others see the new one at once, without reloading

### Requirement: New choices leave built figures alone
When the game gets new choices, figures that were built before SHALL look as they did.

#### Scenario: Figure from before
- **WHEN** a player with an older avatar opens the game
- **THEN** the figure has none of the new things until the player chooses them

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

### Requirement: Figures fit their surroundings
A grown-up figure without a hat SHALL be about as high as a front door, and a child SHALL be smaller. Figures SHALL have the same size on foot, in houses and on wheels: on inline skates and on a skateboard they SHALL stand on legs as long as on foot, and what they hold SHALL fit their size. Faces SHALL stay recognisable.

#### Scenario: At a front door
- **WHEN** a grown-up without a hat stands at a front door
- **THEN** the figure is not higher than the door

#### Scenario: Something in hand
- **WHEN** a figure, grown-up or child, holds a device
- **THEN** the device is in the hand and as much smaller as the figure

#### Scenario: On inline skates
- **WHEN** a player puts on inline skates or gets on a skateboard
- **THEN** the figure is only higher than on foot by the wheels and the helmet
