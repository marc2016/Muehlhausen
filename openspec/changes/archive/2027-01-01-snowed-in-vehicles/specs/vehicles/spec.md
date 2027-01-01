## ADDED Requirements

### Requirement: Parked vehicles get snowed in

While snow lies in the village, snow SHALL gather on vehicles that stand still, the more the longer and the harder it snows, from a dusting to a thick cap that also covers the windscreen. It SHALL fall off within the first metres of a drive. It SHALL melt when the village thaws, and no vehicle SHALL carry snow while none lies in the village. Snow SHALL NOT lie on people in a vehicle, and SHALL NOT hinder anybody from driving.

#### Scenario: Snowed in

- **WHEN** a player parks a car and it goes on snowing
- **THEN** the car is dusted with snow first, and in the end a thick white cap lies on it

#### Scenario: Drive away

- **WHEN** a player drives off in a car that is snowed in
- **THEN** the snow falls off bit by bit within the first metres, and the colour of the car shows again

#### Scenario: Thaw

- **WHEN** the snow in the village melts
- **THEN** the snow on the vehicles melts, too, and they are bare soon after
