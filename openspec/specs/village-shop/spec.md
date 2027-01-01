# village-shop Specification

## Purpose

Defines the village shop, what it sells, and how players earn the Taler to pay for it.

## Requirements

### Requirement: Shop in the village
The house at Bruchstraße 1 SHALL be recognisable as a shop from outside, and the player SHALL be able to walk in through its door and around between counter, fridge, shelves and crates.

#### Scenario: Go shopping
- **WHEN** the player walks into the door of the shop
- **THEN** they stand in the shop, and leave it through the same door

### Requirement: Buy at the shelves
In front of a shelf the player SHALL be able to see its goods with their prices on the phone and buy them. Walking away SHALL close the list.

#### Scenario: Buy food
- **WHEN** the player buys milk and has enough Taler
- **THEN** the price is taken off, and the milk is in the pantry

#### Scenario: Not enough Taler
- **WHEN** something costs more than the player has
- **THEN** it cannot be bought

#### Scenario: Gear is bought once
- **WHEN** the player already has a tent
- **THEN** the shop does not sell them another

### Requirement: Earn Taler

A player SHALL get 10 Taler for an errand, 10 for a job of the fire brigade or the police, 2 for a find and 1 for a deposit bottle. Errands and finds from before the shop SHALL count. What was bought SHALL be kept with the saved game.

#### Scenario: Deliver an errand

- **WHEN** the player delivers an errand
- **THEN** they have 10 Taler more, and the game says so

#### Scenario: Finish a job

- **WHEN** the player finishes a job of the fire brigade or the police
- **THEN** they have 10 Taler more, and the game says so

### Requirement: Deposit bottles
Every day 20 deposit bottles SHALL lie in the village at new places that can be reached on foot, the same for all, and every player SHALL find each of them for themselves.

#### Scenario: The next day
- **WHEN** a player has picked up a bottle and comes back the next day
- **THEN** 20 bottles lie at other places

### Requirement: Goods of the season
A table in the shop SHALL hold goods that are sold only at some times of the year, by the clock of the village: rockets from 27 December to 1 January, presents from 1 to 26 December, Easter eggs from Ash Wednesday to Easter Monday, and pumpkins in October. On every day there SHALL be at least one. The bag SHALL say what there is now.

#### Scenario: New Year's Eve
- **WHEN** the player comes to the table on 31 December
- **THEN** they can buy rockets there, but no presents

#### Scenario: Open a present
- **WHEN** the player opens a present in the bag
- **THEN** the sweets that were in it are in the pantry

### Requirement: Brewing shelf

The shop SHALL sell a kettle and all ingredients for beer all year, and SHALL buy beer from the players for 2 Taler each.

#### Scenario: Sell a beer
- **WHEN** the player sells a lager at the brewing shelf
- **THEN** they have one lager less and 2 Taler more

### Requirement: Taler as a gift
Taler that an admin gave SHALL count like earned ones, each gift exactly once on all devices of the player. The game SHALL say so when they arrive: at once in the village, or else at the next visit.

#### Scenario: In the village
- **WHEN** an admin gives 50 Taler to a player who is in the village
- **THEN** the game of the player says so, and they have 50 Taler more

#### Scenario: Away
- **WHEN** the player comes back after a gift
- **THEN** they get it once, and not again at the visit after that

### Requirement: Hot cocoa at the lake
While the lake is frozen, the hut at the jetty SHALL sell hot cocoa for 2 Taler to players who stand at its counter on foot. The cup SHALL go straight into the hand of the player. In the other seasons the hut SHALL sell nothing.

#### Scenario: Buy a hot cocoa
- **WHEN** the player stands at the counter in winter, taps "Kakao kaufen" and picks the hot cocoa
- **THEN** they have 2 Taler less and the cup in hand, and can drink it

#### Scenario: Summer
- **WHEN** the player stands at the hut in summer
- **THEN** no cocoa is offered

### Requirement: Bakery in Uelzen
The house at Uelzener Dorfstraße 36 SHALL be recognisable as a bakery from outside, and the player SHALL be able to walk in and buy the same goods at the same prices as in the village shop. It SHALL be among the places on the map.

#### Scenario: Buy groceries in Uelzen
- **WHEN** the player walks into the door of the bakery and goes to the fridge
- **THEN** they can buy milk there, and it is in the pantry

#### Scenario: Shop nearby
- **WHEN** somebody who lives in Uelzen goes shopping
- **THEN** they go to the bakery and not to the shop in Mühlhausen

### Requirement: Feed for deer
The camping shelf SHALL sell feed for deer, which the player takes in hand from the bag and cannot eat.

#### Scenario: Buy feed
- **WHEN** the player buys feed at the camping shelf
- **THEN** it is in the bag and can be taken in hand
