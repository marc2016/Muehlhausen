# navigation Specification

## Purpose

Defines how players are led to a place of their choice, on foot, by vehicle and in the air.

## Requirements

### Requirement: Players are led to a place

The game SHALL lead the player to a point of interest or to any spot they choose on the map of the village, until they arrive or end it.

#### Scenario: Go to the shop

- **WHEN** a player chooses the village shop from the list on the large map and taps "Hinführen"
- **THEN** the map closes and the way to the shop is shown

#### Scenario: Go to any spot

- **WHEN** a player taps a spot on the large map that is no point of interest and taps "Hinführen"
- **THEN** the way to the nearest free place there is shown

#### Scenario: Arrive

- **WHEN** the player reaches the place
- **THEN** the game says so and the way disappears

#### Scenario: Change of mind

- **WHEN** the player opens the large map and taps "Beenden"
- **THEN** the way disappears

### Requirement: The way is marked lightly on the ground

The game SHALL mark the way ahead of the player on the ground with light arrows that point along it and do not hide the street, in every season, at night and at every zoom.

#### Scenario: Follow the arrows

- **WHEN** a player walks along the arrows
- **THEN** no fence, house or water is in the way, and the arrows behind the player disappear

### Requirement: The way suits how the player moves

On foot, by bicycle and on a skateboard the way SHALL prefer pavements and paths. In other vehicles it SHALL follow the right-hand lane of the streets, and the part from the street to the goal SHALL be shown for walking. In a helicopter only direction and distance SHALL be shown.

#### Scenario: Get into a car

- **WHEN** a player who is led somewhere gets into a car
- **THEN** the way changes to one along the streets

#### Scenario: Goal away from the street

- **WHEN** a driver reaches the end of the part along the streets and the goal lies further on
- **THEN** the game says that it goes on by foot

### Requirement: A new way is found

When the player leaves the way, the game SHALL find a new one from where they are, without stopping the game meanwhile.

#### Scenario: Take a wrong turn

- **WHEN** a driver takes another street than the one shown
- **THEN** a new way from there appears

### Requirement: Goals that cannot be reached

If a place cannot be reached, the way SHALL lead as close as possible, and on arrival the game SHALL say that one cannot get closer.

#### Scenario: Closed garden

- **WHEN** a player is led to a garden without a gate
- **THEN** the way ends at its fence

### Requirement: The signpost shows the goal

While the player is led, the signpost SHALL show the direction of the way, its remaining length and the name of the goal in place of the errand, and afterwards the errand again.

#### Scenario: Walk with an errand

- **WHEN** a player with an errand is led to another place
- **THEN** the signpost shows that place, and the errand again after the arrival

### Requirement: The way follows a moving goal

When the player is led to a vehicle that drives on, the way SHALL lead to where the vehicle is now. If the vehicle is no longer there, the game SHALL say so and end the navigation.

#### Scenario: Follow a bus

- **WHEN** a player is led to a bus and the bus drives to another street
- **THEN** the way changes and leads to the bus

### Requirement: The cocoa hut is a place in winter

While the lake is frozen, the list of places SHALL name the hut that sells hot cocoa.

#### Scenario: Find the hut

- **WHEN** the player opens the large map in winter and chooses "Kakaohütte am See"
- **THEN** they can be led there

### Requirement: The sledging slope is a place in winter

While snow lies in winter the list of places and the maps SHALL show the start of the sledging slope on the Mühlhauser Berg.

#### Scenario: Find the slope

- **WHEN** the player opens the large map while snow lies and chooses "Rodelhang am Mühlhauser Berg"
- **THEN** they are led to the top of the slope

#### Scenario: Summer

- **WHEN** the player opens the large map in summer
- **THEN** the slope is not on the list

### Requirement: The meadows of the deer are places

The list of places and the maps SHALL show the meadows where the families of deer live.

#### Scenario: Find the deer

- **WHEN** the player chooses "Rehwiese West" on the large map
- **THEN** they are led to the meadow of that family

### Requirement: Errands show the way

While the player carries something for an errand and has chosen no other place, the game SHALL show the way to its destination on the ground and on the maps, and the signpost SHALL show the direction and length of that way.

#### Scenario: Carry a parcel on foot

- **WHEN** a player accepts an errand and walks
- **THEN** arrows on the ground lead to the door of the receiver

#### Scenario: Choose another place meanwhile

- **WHEN** a player with an errand is led to another place and arrives there
- **THEN** the way of the errand is shown again

#### Scenario: Deliver or give up

- **WHEN** the errand is delivered or given back
- **THEN** its way disappears

### Requirement: The way is easy to see on foot

On foot the arrows SHALL stand out from pavements and paths.

#### Scenario: Walk on a pavement

- **WHEN** a player is led along a grey pavement
- **THEN** the arrows have a dark edge
