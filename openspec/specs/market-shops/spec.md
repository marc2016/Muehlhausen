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

The player SHALL be able to buy fruit and vegetables or flowers at the stalls of the weekly market, at the same prices as in the shops.

#### Scenario: Buy apples

- **WHEN** the player stands in front of a fruit stall and presses the button to buy
- **THEN** the fruit and vegetables of the season are on offer
