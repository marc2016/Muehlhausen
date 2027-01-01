# calling-services

## ADDED Requirements

### Requirement: There is a pizzeria at the Denkmal

The house at the corner of Bruchstraße and Uelzener Dorfstraße SHALL be a pizzeria, with a sign and an awning. At its door players SHALL be able to buy pizza with Taler. It SHALL be one of the places that the map leads to.

#### Scenario: Buy at the door

- **WHEN** a player on foot stands at the door and taps "Pizza kaufen"
- **THEN** the phone shows the pizzas with their prices, and a tap puts one in the bag

### Requirement: The pizzeria delivers

Under "Dienste" in the app "Rufen" players SHALL be able to order a pizza that they can afford, one at a time. After some time in the oven a courier SHALL bring it on the scooter along the streets. The price SHALL be paid when the pizza is handed over, and never otherwise. An order can be called off until the scooter is in view.

#### Scenario: The pizza comes

- **WHEN** the scooter has stopped and the player is beside it
- **THEN** the pizza is in the bag, its price is paid, and the scooter drives on

#### Scenario: Nobody comes to the scooter

- **WHEN** the player stays away for 90 seconds
- **THEN** the courier leaves, and nothing is paid

#### Scenario: The scooter is not free

- **WHEN** the scooter is in view or somebody uses it
- **THEN** the app leads to the pizzeria instead
