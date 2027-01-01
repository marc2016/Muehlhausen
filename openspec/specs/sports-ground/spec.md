# sports-ground Specification

## Purpose

The football ground of the village: its fence and gateway, the changing rooms, and the clubhouse with its kiosk and the sale of tickets.

## Requirements

### Requirement: The sports ground is fenced
A fence SHALL run around both pitches through the corners that the owner marked. On foot the pitches SHALL be reached only through the gateway beside the clubhouse, which is always open and wide enough for vehicles.

#### Scenario: Walk to the pitch
- **WHEN** the player comes from the street and walks through the gateway
- **THEN** they reach the pitch

#### Scenario: Walk against the fence
- **WHEN** the player walks against the fence anywhere else
- **THEN** it stops them

### Requirement: Changing rooms open to the sports ground
The changing rooms SHALL be entered through a porch at the left side of their building, which lies inside the fence. Their building SHALL have no door to the street. Inside SHALL be a cabin for each team and showers.

#### Scenario: Come from the pitch
- **WHEN** the player walks into the door of the porch
- **THEN** they stand in the corridor between the two cabins

#### Scenario: Come from the street
- **WHEN** the player walks along the front of the building at the street
- **THEN** there is no door to enter

### Requirement: Clubhouse with a kiosk
The clubhouse SHALL be entered through its door and have a room for the club. The kiosk beside it SHALL sell food and drinks that are in hand at once.

#### Scenario: Buy a sausage
- **WHEN** the player stands at the kiosk, has enough Taler and picks a sausage
- **THEN** the price is taken and the sausage is in hand

### Requirement: Tickets are sold at the gateway
A booth at the gateway SHALL sell tickets to whoever stands outside the fence. The number of tickets SHALL be part of the saved game.

#### Scenario: Buy a ticket
- **WHEN** the player buys a ticket at the booth
- **THEN** the price is taken and the booth says how many tickets they have
