# vehicles Specification

## Purpose

Defines which vehicles there are, how a player gets in and out, and how vehicles move on the map.

## Requirements

### Requirement: Player gets into cars

The game SHALL let a player on foot get into any car within reach, by key and by a button on the screen. The button SHALL be shown only when there is something to do; on touch screens it is part of the controller and SHALL be dimmed instead.

#### Scenario: Get in

- **WHEN** the player stands beside a parked car and presses E or the button
- **THEN** the character sits in the car and the keys, the finger or the controller now drive it

#### Scenario: No car near

- **WHEN** no car is within reach
- **THEN** no button to get in is shown, or on touch screens it is dimmed

### Requirement: Player gets out again

The game SHALL let the player leave the car. A moving car SHALL brake first, and the player SHALL never end up inside an obstacle.

#### Scenario: Get out beside a wall

- **WHEN** the player gets out and the driver's side stands against a wall
- **THEN** the character appears on another side that is free

### Requirement: Cars drive like cars

A car SHALL turn only while it moves, in a curve, SHALL be faster than walking and slower off the streets than on them, and SHALL be able to go backwards.

#### Scenario: Turn around a corner

- **WHEN** the player drives and chooses another direction
- **THEN** the car follows a curve and is shown in the direction it points to

#### Scenario: Opposite direction

- **WHEN** the player chooses the direction behind the moving car
- **THEN** it brakes and then goes backwards

### Requirement: Keys can steer from the driver's view

On a computer the player SHALL be able to choose in the options of the phone that the keys drive vehicles as seen from the driver: W and S or up and down SHALL drive forwards and backwards, A and D or left and right SHALL steer. The browser SHALL remember the choice. Without it the keys SHALL choose the direction on the screen. Walking and the controller of touch screens SHALL stay the same.

#### Scenario: Drive a car that points down

- **WHEN** the player has chosen it, sits in a car that points down on the screen and holds W
- **THEN** the car drives down, and with A it turns to its own left

#### Scenario: Go backwards

- **WHEN** the player holds S and A
- **THEN** the vehicle brakes and then goes backwards, with its rear or its trailer going to the left as seen by the driver

#### Scenario: In a helicopter

- **WHEN** the player holds only D in the air
- **THEN** the helicopter turns to its right on the spot

#### Scenario: On a touch screen

- **WHEN** the player opens the options on a touch screen
- **THEN** there is no such choice

### Requirement: Obstacles stop cars

Buildings, fences, trees, water and the edge of the map SHALL stop a car, and so SHALL vehicles that cannot be pushed aside. The player SHALL always be able to drive away again.

#### Scenario: Hit a house

- **WHEN** a car drives against a house
- **THEN** it stops there and can go back

### Requirement: Cars stand in the village

Cars SHALL stand in car parks, in front of garages and near the place where the game starts, without blocking the streets. Where a larger model has no room, a small car SHALL stand instead. Every vehicle with a place of its own, such as the tow trucks and the emergency vehicles, SHALL find room there.

#### Scenario: Start the game

- **WHEN** a player starts the game
- **THEN** a car is only a few steps away

#### Scenario: Something new is put on the map

- **WHEN** a new thing on the map takes the place of a tow truck, a bus or an emergency vehicle
- **THEN** a test on the real map fails, instead of the vehicle silently missing

### Requirement: There are many models of cars

Besides the small car the game SHALL have city cars, estates, saloons, off-roaders, pick-ups, tradesmen's vans, convertibles, sports cars, classic cars and camper vans, each in several colours and without real brands. The player SHALL be able to drive each of them, and they SHALL differ in size, speed and handling. Everyday models SHALL be more common than convertibles, sports cars, classic cars and camper vans.

#### Scenario: Look around the village

- **WHEN** a player walks through the village
- **THEN** cars of different models are parked there and drive by, the same parked ones for all players

#### Scenario: Drive a convertible

- **WHEN** the player gets into a convertible
- **THEN** the character is seen in the open car

#### Scenario: Tow a van

- **WHEN** a tow truck puts down a van or another long car
- **THEN** it stands clear of the bed

### Requirement: Player drives tractors

The game SHALL have tractors that the player gets into like a car. They SHALL be slower than cars on streets and faster than cars on fields.

#### Scenario: Cross a field

- **WHEN** the player drives a tractor from a street onto a field
- **THEN** it keeps most of its speed

### Requirement: Tractors pull trailers

The player SHALL be able to hitch a trailer that stands behind the tractor and to unhitch it anywhere, by key and by button. A trailer SHALL follow the tractor on its drawbar and SHALL stop at obstacles like any vehicle.

#### Scenario: Drive a curve

- **WHEN** a tractor with a trailer turns
- **THEN** the trailer turns later and takes the shorter way through the curve

#### Scenario: Go backwards

- **WHEN** the player drives backwards with a trailer
- **THEN** the trailer goes in the chosen direction and does not fold up

#### Scenario: Leave a trailer

- **WHEN** the player unhitches the trailer and drives away
- **THEN** it stays there and can be hitched again

### Requirement: Player rides bicycles and skateboards

The game SHALL have bicycles, skateboards and inline skates that the player gets on and off like a vehicle, and the player SHALL stay visible on them. On streets all SHALL be faster than sprinting and slower than a car. A bicycle SHALL stand ready at every bicycle rack of the map.

#### Scenario: Ride a bicycle

- **WHEN** the player gets on a bicycle and rides
- **THEN** the character sits on it and the pedals turn

#### Scenario: Ride inline skates

- **WHEN** the player puts on inline skates and rides
- **THEN** the character pushes off with one leg after the other

#### Scenario: Turn around

- **WHEN** the player chooses the opposite direction on a bicycle
- **THEN** it turns around instead of going backwards

#### Scenario: Take a bicycle from a rack

- **WHEN** the player comes to a bicycle rack, such as the one of a station, when the game starts
- **THEN** a bicycle stands at it that the player can get on and ride away, and none is only drawn

### Requirement: Skateboard can jump

The player SHALL be able to jump with a skateboard by key and by button, and SHALL NOT get off in the air.

#### Scenario: Jump

- **WHEN** the player presses the space bar on a skateboard
- **THEN** the skateboard and the character leave the ground for a moment while the shadow stays on it

### Requirement: Player drives combine harvesters

The game SHALL have combine harvesters on the corn fields that the player gets into like a car. They SHALL be the slowest vehicles with an engine, SHALL keep most of their speed on fields and SHALL reap the corn while their header is down.

#### Scenario: Drive over a field

- **WHEN** the player drives a combine harvester with its header down
- **THEN** its reel turns, stubble and a row of straw stay behind it, and the reel stands still again when the machine stops

### Requirement: Player drives buses

The game SHALL have buses that the player gets into like a car, one of them at a bus stop. They SHALL be slower than cars and need more room to turn.

#### Scenario: Drive a bus

- **WHEN** the player gets into the bus at the stop and drives
- **THEN** it takes wide curves and is slower than a car

### Requirement: Player drives fire engines

The game SHALL have fire engines that the player gets into like a car, one of them at the station of the volunteer fire brigade. The player SHALL be able to switch the blue lights by key and by button, and other players SHALL see them.

#### Scenario: Switch the blue lights on

- **WHEN** the player presses L or the button in a fire engine
- **THEN** its two blue lights flash in turn until they are switched off

#### Scenario: Leave with blue lights

- **WHEN** the player gets out while the blue lights are on
- **THEN** they go on flashing

### Requirement: Tractors work with implements

The game SHALL have a plough, a disc harrow, a seed drill, a sprayer, a slurry tanker, a manure spreader, a mower, a rake, a round baler and a loader wagon, which are hitched like trailers.

#### Scenario: Hitch a plough

- **WHEN** the player backs up to the plough and hitches it
- **THEN** it follows the tractor and is ready for work

### Requirement: Machines are lowered or unfolded for work

The player SHALL be able to start and stop the work of a machine by key and by button. A wide machine SHALL be folded on the road and SHALL unfold only where there is room.

#### Scenario: Unfold beside a wall

- **WHEN** the player unfolds the mower and a wall is in the way
- **THEN** it stays folded

#### Scenario: Leave a machine

- **WHEN** the player unhitches an unfolded machine
- **THEN** it folds up

### Requirement: Player drives more farm machines

The game SHALL have a large tractor that pulls the same implements, a forage harvester, a beet harvester and a telescopic loader.

#### Scenario: Harvest beets

- **WHEN** the player drives the beet harvester over a beet field
- **THEN** the beets are gone behind it

### Requirement: Player drives emergency vehicles

The game SHALL have a patrol car, a police van, an ambulance and a car of the emergency doctor, spread over the village. They SHALL have blue lights and a siren that work like those of a fire engine.

#### Scenario: Drive with blue lights

- **WHEN** the player gets into the ambulance and presses L or the button
- **THEN** its blue lights flash in turn until they are switched off

### Requirement: Player flies helicopters

The game SHALL have a police helicopter and a rescue helicopter that the player gets into like a car. In the air nothing on the ground SHALL be in their way, and they SHALL stay over the map. Nothing on the ground SHALL end a flight.

#### Scenario: Fly over a house

- **WHEN** the player takes off by key, by button or by pushing a direction, and flies towards a house
- **THEN** the helicopter flies over it and its shadow falls below it

#### Scenario: Seen by others

- **WHEN** another player flies a helicopter
- **THEN** it is shown in the air with its rotor turning

#### Scenario: Fly over people and animals

- **WHEN** the player flies low or hovers over passers-by or animals
- **THEN** the player stays in the helicopter and goes on flying

### Requirement: Helicopters land only where there is room

A helicopter SHALL land only where all the ground below it is free, and nobody SHALL get out in the air.

#### Scenario: Land on a roof

- **WHEN** the player wants to land or get out above a house
- **THEN** the helicopter stays in the air and the button says that there is no room

#### Scenario: Land on a meadow

- **WHEN** the player presses E above a free meadow
- **THEN** the helicopter lands and the player gets out

#### Scenario: Player is gone in the air

- **WHEN** a player leaves the game while they fly
- **THEN** the helicopter stands on its pad again

### Requirement: Player drives go-karts

The game SHALL have go-karts that the player gets into like a car and stays visible in. They SHALL turn more tightly than a car and SHALL be slow on open ground.

#### Scenario: Drive a go-kart

- **WHEN** the player gets into a go-kart and drives
- **THEN** the character sits in it with a helmet on

### Requirement: Tow trucks take cars away

The game SHALL have tow trucks that pull a car, a patrol car or a go-kart from behind onto their bed, by key and by button, carry it and put it down elsewhere. The truck SHALL stand still meanwhile, and the action SHALL be offered only where the bed and the car have room.

#### Scenario: Load a car

- **WHEN** the player backs up to a parked car, stops and presses F or the button
- **THEN** the bed comes down, a rope pulls the car up, and the bed goes back with the car on it

#### Scenario: Put a car down

- **WHEN** the player stops elsewhere with a loaded car and presses F or the button
- **THEN** the car stands on the ground behind the truck and can be driven again

#### Scenario: No room

- **WHEN** a wall is between the truck and the car
- **THEN** loading is not offered

### Requirement: Vehicles push others aside

A vehicle that the player drives SHALL push other vehicles in its way, parked or driven by a villager, more slowly the heavier they are. None SHALL be pushed into an obstacle or through another vehicle. Bicycles and skateboards SHALL NOT push anything.

#### Scenario: A parked car is in the way

- **WHEN** the player drives a car slowly against a parked car
- **THEN** the parked car slides away in front of it, and turns if it is hit at a corner

#### Scenario: A wall behind it

- **WHEN** the pushed car reaches a wall
- **THEN** both stop, and the player can drive back

### Requirement: Helmets

The character SHALL wear a helmet on skateboards, inline skates and bicycles and in go-karts, and SHALL take it off when getting off. Other players SHALL see it.

#### Scenario: Get on a bicycle

- **WHEN** a player with a hat gets on a bicycle
- **THEN** the character wears a helmet instead of the hat until it gets off

### Requirement: Horse trailers carry horses

The game SHALL have three horse trailers beside the pasture with horses near the start: a closed one and an open one of wood for two horses each, and a large one for four. The player SHALL be able to load a horse that they lead at the back of a trailer nobody pulls at the moment, and to let the horses out there again. The ramp SHALL come down while it is needed. Horses in a trailer SHALL be seen in it where its walls do not hide them, and a vehicle that pulls horses SHALL be slower than without them.

#### Scenario: Load a horse

- **WHEN** the player leads a horse to the back of a trailer with room and presses E or the button "Einladen"
- **THEN** the horse walks up the ramp and stands in the trailer

#### Scenario: Trailer is full

- **WHEN** the player leads a horse to a trailer without room
- **THEN** loading is not offered

#### Scenario: Let a horse out

- **WHEN** the player stands behind a trailer with horses and presses E or the button "Ausladen"
- **THEN** one horse comes out; on a meadow it begins to graze there, elsewhere the player leads it

### Requirement: Cars pull small horse trailers

Off-roaders and pickups SHALL be able to pull the two small horse trailers, hitched and unhitched as with a tractor. They SHALL NOT pull the large one or farm machinery. Tractors SHALL pull all of them.

#### Scenario: Hitch a trailer to a pickup

- **WHEN** the player backs a pickup up to a small horse trailer and presses F or the button
- **THEN** the trailer follows the pickup

#### Scenario: Too heavy

- **WHEN** a pickup stands in front of the large horse trailer or a tipper
- **THEN** hitching is not offered

### Requirement: No driving after a beer

For five minutes after a beer with alcohol the player SHALL not be able to drive, and the game SHALL say how long that lasts. Riding along SHALL stay possible.

#### Scenario: Get into a car

- **WHEN** the player has just drunk a lager and wants to get into a parked car
- **THEN** they stay outside, and the game says when they can drive again

#### Scenario: Malt beer

- **WHEN** the player has drunk a malt beer
- **THEN** they can drive at once

### Requirement: Usual cars pull open trailers

Cars SHALL be able to pull open trailers, hitched and unhitched as with a tractor, except sports cars and convertibles. Only off-roaders, pickups and tractors SHALL pull horse trailers, and only tractors farm trailers. Three open trailers SHALL stand near the start: a small one, a large flat one, and a low one with a ramp.

#### Scenario: Hitch an open trailer

- **WHEN** the player backs an estate car up to an open trailer and presses F or the button
- **THEN** the trailer follows the car

#### Scenario: Too heavy for a small car

- **WHEN** a small car stands in front of a horse trailer or a tipper
- **THEN** hitching is not offered

### Requirement: Open trailers take things from the bag

The player SHALL be able to put firewood, food, pumpkins and presents from the bag into the small and the large open trailer and to take them out again, on foot beside a trailer that nobody pulls at the moment. The small one SHALL take 30 pieces and the large one 60. What is loaded SHALL be seen in the trailer.

#### Scenario: Load firewood

- **WHEN** the player stands beside the trailer, presses E or the button "Beladen" and taps on the firewood in the bag
- **THEN** wood goes from the bag into the trailer and is seen there, also on the drive

#### Scenario: Trailer is full

- **WHEN** the trailer has no room left
- **THEN** nothing more leaves the bag, and the panel says so

#### Scenario: Bag is full

- **WHEN** the player unloads more firewood than the bag has room for
- **THEN** the rest stays in the trailer

### Requirement: Ramp trailer takes small vehicles

The player SHALL be able to load a go-kart, or up to two bicycles or skateboards, that stand behind the ramp trailer, and to let them down again. The ramp SHALL come down while it is needed. Vehicles on the trailer SHALL move with it and SHALL NOT be ridden meanwhile.

#### Scenario: Take a bicycle along

- **WHEN** a bicycle stands behind the trailer and the player presses E or the button "Aufladen" there
- **THEN** it goes up the ramp and comes along when the trailer is pulled

#### Scenario: Unload

- **WHEN** the player chooses "Abladen" behind the trailer and there is room
- **THEN** the vehicle rolls down and can be ridden

#### Scenario: No room

- **WHEN** a go-kart or two bicycles are on the trailer
- **THEN** loading another vehicle is not offered

### Requirement: Boat trailers carry boats

The game SHALL have small and large boat trailers, at the lake and near the start of the game. A small one SHALL carry a pedal boat, a rowing boat or a rubber dinghy, a large one every boat. Cars that pull open trailers SHALL pull the small one. Only off-roaders, pickups and tractors SHALL pull the large one. The boat on a trailer SHALL be seen from all sides.

#### Scenario: Bring a boat to the lake

- **WHEN** the player drives off with a boat trailer that has a boat on it
- **THEN** the boat stays on the trailer until it is launched

#### Scenario: Too large

- **WHEN** a motorboat floats behind a small trailer
- **THEN** pulling it up is not offered

### Requirement: Riders look like the figure on foot

On bicycles, skateboards, inline skates and in go-karts the character SHALL be the flat figure on foot, turned with the vehicle, and SHALL have the proportions, the face and the flat colours of the figure on foot. Beard, glasses and marks in the face SHALL be seen as far as the helmet leaves them in view. This SHALL also go for other players and for the postman.

#### Scenario: Ride towards the viewer

- **WHEN** a player rides a bicycle down the screen
- **THEN** both eyes of the character are seen below the helmet

#### Scenario: Ride to the side

- **WHEN** a player rides a skateboard to the right
- **THEN** the character is seen from the side with one eye

#### Scenario: Ride away

- **WHEN** a player rides up the screen
- **THEN** the character shows its back and no face

#### Scenario: Ride with a beard

- **WHEN** a player whose avatar has a long beard rides towards the viewer or to the side
- **THEN** the beard is seen below the helmet, and from behind it is not

### Requirement: Ice skates for the frozen lake

The player SHALL be able to put on ice skates from the bag while standing on the ice, and move faster with them than on foot. Ice skates SHALL NOT leave the ice. Whoever wears them SHALL look like the villagers who skate on the lake: the flat figure on foot in its own clothes, with white boots, short steps and no helmet. This SHALL also go for other players.

#### Scenario: Skate on the lake

- **WHEN** it is winter and the player puts on the ice skates on the frozen lake
- **THEN** they glide across the ice faster than on foot

#### Scenario: Try ice skates elsewhere

- **WHEN** the player chooses the ice skates away from the ice
- **THEN** the game says that they are for the frozen lake

#### Scenario: Look like the other skaters

- **WHEN** the player skates past the villagers on the lake
- **THEN** the character is a flat figure as they are, in the clothes of the avatar and with white boots, and wears no helmet

#### Scenario: Jump on the ice

- **WHEN** the player jumps on ice skates
- **THEN** the figure leaves the ice for a moment while its shadow stays on it

### Requirement: New vehicles do not stop the game

The game SHALL compute the pictures of vehicles in small steps, beginning before they come into view. While a new picture is not ready, a vehicle SHALL keep its last one, and one that has none yet SHALL appear a moment later.

#### Scenario: A model is seen for the first time

- **WHEN** the player rides through the village and a model of vehicle comes near that was not in view before
- **THEN** the game goes on meanwhile

#### Scenario: Somebody drives away

- **WHEN** a villager drives away with a parked car and the picture with a driver is not ready yet
- **THEN** the car moves with its last picture until the new one is there

### Requirement: Far vehicles cost nothing

Where the game looks for the vehicle next to the player, for vehicles in the way of a car or for vehicles in the way of a train, it SHALL rule out those that are too far away before it measures anything else.

#### Scenario: A train passes

- **WHEN** a train runs through the village
- **THEN** only vehicles near the train are checked against its track
- **AND** a vehicle on the track is still moved out of the way

### Requirement: Sled for the slopes in winter

Every player SHALL have a sled in the bag. While snow lies in winter it SHALL slide down slopes by itself, faster where they are steeper, and SHALL come to rest on level ground. The player SHALL be able to steer, to brake and to push off slowly, but not to ride up a slope. Cleared streets SHALL brake it. Obstacles SHALL stop it without harm. Without snow nobody SHALL get on it.

#### Scenario: Slide down the hill

- **WHEN** the player gets on the sled in winter at the board of the Mühlhauser Berg, facing the valley
- **THEN** it slides down the hill faster than somebody sprints, and stands still some way after the slope ends

#### Scenario: Brake

- **WHEN** the player steers against the direction of travel or holds the brake
- **THEN** the sled stops, also on the slope

#### Scenario: Uphill

- **WHEN** the player tries to ride up the hill
- **THEN** the sled does not get up, and the player has to walk

#### Scenario: Summer

- **WHEN** the player uses the sled in summer, or in winter while no snow lies
- **THEN** a message says that there is no snow

#### Scenario: Winter ends

- **WHEN** the snow melts or the season changes while somebody sits on a sled
- **THEN** they stand beside it and it is back in the bag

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

### Requirement: Pictures of vehicles are drawn in parts

The picture of a vehicle for a new heading SHALL be drawn over as many frames as it needs within the time that vehicles have in each frame; until it is there the vehicle SHALL keep the picture it had.

#### Scenario: A lorry turns

- **WHEN** a lorry turns to a heading in which it was not seen before
- **THEN** it keeps its last picture for a few frames and no frame waits for the new one

### Requirement: Player drives lorries

The game SHALL have a box lorry, a tipper and a tractor unit for semi-trailers, which the player gets into and drives like cars. They SHALL be slower than cars and need more room in curves. They SHALL stand in the industrial estate, and a box lorry also near the start.

#### Scenario: Drive a lorry

- **WHEN** the player stands beside a lorry and presses E or the button "Einsteigen"
- **THEN** the player sits behind its windscreen and can drive it

### Requirement: Tractor units pull semi-trailers

The game SHALL have semi-trailers with a curtain, a container, a tank and timber. A tractor unit SHALL be able to back under the front of one, to hitch it and to leave it anywhere, by key and by button. Only tractor units SHALL pull semi-trailers, and they SHALL pull nothing else. The trailer SHALL lie on the tractor unit, with the cabin in front of it or behind it as seen by the viewer.

#### Scenario: Hitch a semi-trailer

- **WHEN** the player backs a tractor unit under the front of a semi-trailer and presses F or the button "Anhängen"
- **THEN** the trailer follows the tractor unit and bends in curves

#### Scenario: Wrong vehicle

- **WHEN** a tractor or a car stands in front of a semi-trailer
- **THEN** it cannot be hitched

### Requirement: Tipper pours out soil

The player SHALL be able to raise and lower the body of the tipper, by key and by button. While it is up, the soil SHALL slide out and lie behind the tipper as a heap for some minutes, and the tipper SHALL only creep. An empty tipper SHALL get new soil while it stands beside a heap of soil or sand with its body down. Other players SHALL see the body go up and down.

#### Scenario: Tip

- **WHEN** the player presses G or the button "Kippen" in a tipper with soil
- **THEN** the body goes up, the soil ends as a heap behind the tipper, and the body is empty

#### Scenario: Load again

- **WHEN** an empty tipper stands beside a heap of soil with its body down
- **THEN** its body fills with soil

### Requirement: Player drives carriages with horses

The game SHALL have an open carriage and a covered wagon with two horses each, and a small carriage with one horse. The player SHALL be able to get onto the box and drive them anywhere where other vehicles can go, also on tracks and fields. The horses SHALL move their legs while the carriage moves and stand still while it stands. Horses and carriage SHALL always point to the same direction.

#### Scenario: Drive a carriage

- **WHEN** the player stands beside a carriage and presses E or the button "Aufsteigen"
- **THEN** they sit on the box with the reins and drive it like other vehicles

#### Scenario: Neigh

- **WHEN** the player drives a carriage and presses H or the button "Wiehern"
- **THEN** the horses neigh

#### Scenario: Another player rides along

- **WHEN** another player gets on while a carriage stands that the player drives
- **THEN** they are seen on the bench of the open carriage, or beside the driver on the others

### Requirement: Open carriage has runners in the snow

The open carriage SHALL have runners instead of wheels while snow lies.

#### Scenario: Snow lies

- **WHEN** snow lies in the village
- **THEN** the open carriage stands and drives on runners, and leaves their lines in the snow

### Requirement: Taxis look like those in Germany

Taxis SHALL be light ivory, with the word "TAXI" on their sides and a yellow sign on the roof that is less than half as wide as the car.

#### Scenario: A taxi beside other cars

- **WHEN** a taxi stands in the street
- **THEN** its colour, the word and the small sign on the roof show that it is a taxi

### Requirement: Vehicles out of view take little of each frame

While the map is shown, getting vehicles ready that are not in view yet SHALL take only a small part of each frame, less than for those in view.

#### Scenario: Many vehicles near the start

- **WHEN** the game has started in a place with many vehicles around it
- **THEN** their pictures are made little by little, without slowing the game down

### Requirement: A picture that was begun is finished

The game SHALL finish and show the picture that it has begun for a vehicle before it begins the next one for it, so that a vehicle that turns faster than its pictures are drawn still turns. A carriage, its pole and its horses SHALL do so together.

#### Scenario: A helicopter turns in a circle

- **WHEN** the player flies a helicopter and turns without a pause
- **THEN** it is shown in new directions again and again, at most a few frames behind

#### Scenario: A carriage trots around a bend

- **WHEN** the player drives a carriage around a bend while the horses trot
- **THEN** the carriage and its horses turn with it

### Requirement: Vehicles without a picture come first

In each frame the game SHALL first draw pictures for vehicles in view of which nothing is shown yet, and the driven vehicle SHALL leave a part of the time to the others.

#### Scenario: Driving into a street with parked cars

- **WHEN** the player drives and steers into a street where cars stand
- **THEN** the cars appear while the player's own vehicle keeps turning

### Requirement: Pictures are drawn ahead

With the time that is left the game SHALL draw the pictures of the driven vehicle in the directions next to its own, and those of vehicles that are about to come into view. The shapes of the kinds of vehicles SHALL be worked out beside the game where the browser allows it, and by the game itself otherwise.

#### Scenario: Standing in a car for a moment

- **WHEN** the player has sat in a car for some seconds and then steers
- **THEN** the car turns at once

### Requirement: Slow devices get as many pictures

The time for pictures of vehicles in a frame SHALL grow with the time that the frame before took, up to a limit, so that a device that shows fewer frames does not draw fewer pictures in a second.

#### Scenario: A phone that shows thirty frames in a second

- **WHEN** the game runs at half the usual rate
- **THEN** each frame has about twice the time for pictures of vehicles

### Requirement: A driving aid helps to stay on the street

The game SHALL offer a driving aid that is on unless the player switches it off in the options, and SHALL keep the choice in the browser. With it, a motor vehicle on a street whose driver steers roughly along the street SHALL follow the direction of the street and be turned a little towards its middle; steering across the street SHALL stay free. Light vehicles, what is pushed on foot, boats, sleds and what flies SHALL not be led.

#### Scenario: One key along a slanted street

- **WHEN** the player holds one arrow key in a car on a street that runs twenty degrees off that direction
- **THEN** the car follows the street

#### Scenario: Turning off at a junction

- **WHEN** the player steers across the street
- **THEN** the car turns there as without the aid

### Requirement: The driving aid calms the vehicle

With the driving aid, small corrections SHALL turn a vehicle more slowly than large ones, motor vehicles SHALL go slower in the streets of the village than on main roads, where they reach their top speed, and the view SHALL look ahead of a fast vehicle in the direction it goes.

#### Scenario: Through the village and onto the main road

- **WHEN** the player drives a car at full gas through a street of the village and then onto the main road
- **THEN** it goes at about two thirds of its top speed in the village and at its top speed on the main road

#### Scenario: Seeing the way

- **WHEN** a car goes fast
- **THEN** more of the map is seen in front of it than behind it

### Requirement: The joystick can steer like a wheel

On touch screens the options SHALL offer that the joystick steers motor vehicles to the left and right of the driver, whatever the view shows, while R2 and R1 stay gas and brake. It SHALL be off at first.

#### Scenario: Wheel on a tablet

- **WHEN** the player has chosen it, holds R2 and pushes the joystick to the right
- **THEN** the car turns to the right of its driver

### Requirement: Figures are seen behind the glass

Whoever sits in a vehicle with windows SHALL be seen behind the glass as the figure on foot, with its face, hair, hat and clothes, in the window that shows it best from the direction of the vehicle. This SHALL go for the player, other players, villagers and a second person in the vehicle. At night a light in the cabin SHALL shine on them. In the open car the whole upper body SHALL be seen.

#### Scenario: Drive towards the viewer

- **WHEN** a player drives a car down the screen
- **THEN** both eyes of the character are seen behind the windscreen

#### Scenario: Drive away

- **WHEN** a player drives a car up the screen
- **THEN** the back of the head is seen in the rear window

#### Scenario: Two in a vehicle

- **WHEN** two players sit in a tractor that comes down the screen
- **THEN** both faces are seen side by side

#### Scenario: Drive at night

- **WHEN** a player drives a car in the dark
- **THEN** the character behind the glass is lit

### Requirement: Emergency vehicles stand at their stations in Unna

A police car and a police bus SHALL stand at the police station of Unna, and two ambulances and an emergency doctor's car in front of the ambulance station. They SHALL leave the streets free.

#### Scenario: Visit the ambulance station

- **WHEN** a player comes to the ambulance station
- **THEN** two ambulances and the doctor's car stand in front of its gates and can be driven away

### Requirement: Driving through a tunnel

The player SHALL be able to drive through the tunnel with everything that is heavier than a bicycle. Meanwhile they SHALL see its street, its walls, its lamps and the other vehicles in it, while the town above goes dark, and the display SHALL name the tunnel. They SHALL NOT get out there. On foot, on a bicycle and the like they SHALL stay on the square above.

#### Scenario: Drive in

- **WHEN** the player drives a car down the ramp into the tunnel
- **THEN** the tunnel appears around the car, and the town comes back as soon as the car is out at the other end

#### Scenario: Try to get out

- **WHEN** the player brakes in the tunnel and wants to get out
- **THEN** they stay in the car

### Requirement: Vehicles look flat and turn softly

All vehicles SHALL be drawn in flat colours and hardly from above, as the people and houses are, and SHALL still be shown in 32 directions. This SHALL go for the vehicles of players, traffic, post, winter service and motorway. Trains SHALL be seen from above as their tracks are. A vehicle that points up or down the screen SHALL be drawn with its front where it is on the map, and what it pulls, carries or is pulled by SHALL be drawn close to it.

#### Scenario: Drive a curve

- **WHEN** a player drives a car from the right of the screen to its lower edge
- **THEN** the car turns in several steps, and its roof is hardly seen while it points to the side

#### Scenario: Drive up to a wall

- **WHEN** a player drives a lorry down the screen until something stops it
- **THEN** the lorry is seen right before it

#### Scenario: Leave a trailer

- **WHEN** a player unhitches a trailer that points up or down the screen
- **THEN** it glides to its place and does not jump

### Requirement: Vehicles are in the way where they are seen

A vehicle that stands around SHALL stop the player, on foot and at the wheel, only where its picture touches the ground.

#### Scenario: Walk past a parked lorry

- **WHEN** a lorry stands pointing down the screen and the player walks by above its picture
- **THEN** nothing invisible stops them

### Requirement: Parked vehicles can drive off

No vehicle SHALL be parked where a lamp, a tree or anything else stands under it.

#### Scenario: Drive off with the hitched semi-trailer

- **WHEN** the player gets into the tractor unit that has its trailer at the start of the game and drives ahead
- **THEN** it drives off, and the trailer follows
