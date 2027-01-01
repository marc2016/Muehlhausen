# calling-services Specification

## Purpose

Defines which services players can call with their phone, what reporting a problem pays, how the fire brigade, the police and craftspeople help, how pizza is delivered, and how a taxi comes.

## Requirements

### Requirement: Players report blocked gullies

Under "Dienste" in the app "Rufen" players SHALL be able to report the nearest blocked gully if it is within 20 metres. Further away the button to report SHALL be greyed out, and the app SHALL say how far it is and lead there. Calling SHALL cost nothing. There SHALL be one report at a time, and it can be called off until the sweeper is in view.

#### Scenario: Report a gully
- **WHEN** a player beside a blocked gully taps "Melden"
- **THEN** the app says that the sweeper is coming and how far it still has to go

#### Scenario: Too far away
- **WHEN** the nearest blocked gully is further away
- **THEN** the app says how far it is, "Melden" is greyed out, and "Hin" leads there

#### Scenario: No sweeper is free
- **WHEN** somebody else uses the sweeper
- **THEN** the app says so, and "Melden" is greyed out

### Requirement: The sweeper comes and frees the gully

A villager SHALL drive the sweeper along the streets from out of view to the gully, free it and drive on, also out of a dead end. If the player stands in its way, the game SHALL ask them to make room.

#### Scenario: Watch it work
- **WHEN** the sweeper has stopped at the gully
- **THEN** the water runs off within seconds, and the sweeper drives away

### Requirement: Reports pay

Whoever has reported a gully SHALL get 2 Taler once it is free, once for each gully, also if a sweeper on its round was faster. Whoever frees it themselves SHALL only get what that pays.

#### Scenario: The gully is free
- **WHEN** the called sweeper has freed the gully
- **THEN** the game thanks the player and the 2 Taler are in the purse

#### Scenario: Called off
- **WHEN** the player calls the sweeper off
- **THEN** nothing is paid, and the gully can be reported again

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

### Requirement: A taxi can be called

Under "Dienste" in the app "Rufen" players SHALL be able to call a taxi, one at a time. It SHALL come along the streets from out of view and wait beside the player. It SHALL be possible to call it off until it is in view.

#### Scenario: The taxi comes

- **WHEN** a player has called a taxi
- **THEN** it stops at the street near them, and they can ride along or drive it

#### Scenario: Nobody gets in

- **WHEN** nobody gets into the taxi, and the player goes away or five minutes pass
- **THEN** it drives on

### Requirement: Players call the fire brigade, the police and craftspeople

Under "Dienste" in the app "Rufen" the fire brigade, the police and the craftspeople SHALL always be listed, each with what has happened nearest to the player. Within 20 metres of the place players SHALL be able to call them, which costs nothing. Further away the button to call SHALL be greyed out, and the app SHALL say how far it is and lead there. A call can be taken back until the vehicle is in view.

#### Scenario: Beside a fire
- **WHEN** a player beside a burning bin taps "Rufen" at the fire brigade
- **THEN** the app says that the fire engine is coming and how far it still has to go

#### Scenario: Further away
- **WHEN** the nearest place is further away than 20 metres
- **THEN** "Rufen" is greyed out, and "Hin" leads to the place

#### Scenario: No vehicle is free
- **WHEN** somebody uses the vehicle or it stands in view
- **THEN** the app says so, and "Rufen" is greyed out

### Requirement: Those who were called do the work

The vehicle SHALL come along the streets from out of view. Somebody SHALL get out, walk to the place, do the work, get in again and drive on. The player SHALL get 2 Taler once it is done.

#### Scenario: The fire brigade puts out a fire
- **WHEN** the fire engine has stopped
- **THEN** a firefighter walks up, puts out the fire with the hose, and the player is thanked and gets 2 Taler

#### Scenario: The player takes over
- **WHEN** the player takes on the same place as a job after calling
- **THEN** those who were called leave it to the player, who is paid for the job only
