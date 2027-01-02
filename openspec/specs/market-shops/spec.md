# market-shops Specification

## Purpose

Defines the shops and stalls at the market place of Unna: how they are recognised and what they sell.

## Requirements

### Requirement: Shops stand at the market place of Unna

On the market place of Unna there SHALL be an ice cream parlour, a bookshop and a florist, each recognisable from outside by its sign and its windows. The player SHALL be able to walk in through the door of each. They SHALL be among the places on the map. They SHALL NOT change the number of any building.

#### Scenario: Go in

- **WHEN** the player walks into the door of the bookshop
- **THEN** they stand in the shop between its shelves, and leave it through the same door

### Requirement: The ice cream parlour serves at its counter

The ice cream parlour SHALL sell ice cream, coffee and cake. What is bought SHALL be in the hand of the player at once.

#### Scenario: Buy a cone

- **WHEN** the player buys a cone at the counter and has enough Taler
- **THEN** the price is taken off, and the player holds the cone and can eat it

### Requirement: Bunches of flowers are on sale all year

The florist SHALL sell bunches of flowers of the season, at least two kinds on every day of the year. A bunch SHALL be enough to bind a bouquet.

#### Scenario: A bouquet in winter

- **WHEN** the player buys a bunch in January
- **THEN** its flowers are in the bag, and a bouquet can be bound from them

### Requirement: Books can be bought and read

The bookshop SHALL sell books that the player buys once and keeps. The bag SHALL list them, and a tap SHALL open a book, in which the player can turn the pages.

#### Scenario: Read a book

- **WHEN** the player has bought a book and taps on it in the bag
- **THEN** its first page is shown, and the next one can be opened

### Requirement: The stalls of the weekly market sell

While the weekly market is there, the player SHALL be able to buy fruit and vegetables or flowers at its stalls, at the same prices as in the shops.

#### Scenario: Buy apples

- **WHEN** the player stands in front of a fruit stall on a market day and presses the button to buy
- **THEN** the fruit and vegetables of the season are on offer

### Requirement: The weekly market is there on market days only

The stalls of the weekly market and those who sell there SHALL be on the market place of Unna on Tuesdays and Fridays from 7 to 14 o'clock by the clock of the game, but not on public holidays. At all other times the place SHALL be free to walk on. A stall SHALL NOT appear where a player, a villager or a vehicle is, but wait until they have left.

#### Scenario: On a Saturday

- **WHEN** the player comes to the market place on a Saturday
- **THEN** there are no stalls, and the player can walk where they stand on market days

#### Scenario: The market ends

- **WHEN** the clock strikes two on a Friday while the player looks at what a stall sells
- **THEN** the stalls are gone, and the offer closes
