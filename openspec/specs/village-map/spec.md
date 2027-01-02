# village-map Specification

## Purpose

Defines what the map of Mühlhausen shows, where its data comes from and how players move on it.

## Requirements

### Requirement: Map shows the real village
The map SHALL show the streets, waters, woods, fields, railway and buildings of Mühlhausen at their real position, taken from OpenStreetMap, with one scale for the whole map.

#### Scenario: Follow a known street
- **WHEN** a player follows the Heerener Straße through the village
- **THEN** the junctions come in the same order and at the same distances as in reality

### Requirement: Streets look like those of the village
Village streets SHALL be asphalt, with room for two cars side by side, and SHALL show the traffic lights and zebra crossings that OpenStreetMap has at their real position.

#### Scenario: Arrive at the railway bridge
- **WHEN** a player follows the Heerener Straße to the railway bridge
- **THEN** traffic lights stand on both sides of it

### Requirement: Heights are visible
The map SHALL show where the ground rises and falls, and the player SHALL be able to read the height of the place.

#### Scenario: Go up to the Hellweg
- **WHEN** a player goes from the middle of the village to the south
- **THEN** light and shade show the slope and the displayed height rises

### Requirement: Source is credited
Wherever the map is shown, the game SHALL show "© OpenStreetMap contributors" with a link to the licence.

#### Scenario: Open the map
- **WHEN** the map is visible
- **THEN** the credit is visible without any further step

### Requirement: Streets are usable by car
Every street on the map SHALL be wide enough for a car, free of obstacles and connected to the other streets, unless its only connection lies outside the map.

#### Scenario: Drive to another street
- **WHEN** a car drives from the middle of the village to any other connected street
- **THEN** it can get there without leaving the roads

#### Scenario: Drive under the railway
- **WHEN** a car follows the Heerener Straße to the railway bridge
- **THEN** it passes below the tracks

### Requirement: Map is reproducible
Building the map twice from the same data SHALL give the same files.

#### Scenario: Rebuild the map
- **WHEN** a developer runs the build script without changing data or script
- **THEN** no file of the map changes

### Requirement: Player walks through the village
The game SHALL let the player walk through the map and stop at buildings, water and other obstacles.

#### Scenario: Walk into a house
- **WHEN** the player walks against the wall of a house
- **THEN** the character stops in front of it

### Requirement: Village is plausible
Things on the map SHALL stand where they make sense: every house whose front is not hidden by another building SHALL have a free door with a path to the street wherever there is room for one, fences SHALL NOT cross each other, and traffic lights for opposing streets or for both sides of the railway bridge SHALL NOT be green at the same time.

#### Scenario: Visit a house
- **WHEN** a player follows the path from the street to a house
- **THEN** it leads to the door, and neither a fence nor a tree is in the way

#### Scenario: Wait at the railway bridge
- **WHEN** the light on one side of the bridge is green
- **THEN** the light on the other side is red

### Requirement: Football pitches have goals
Every football pitch SHALL have a goal at both ends, in the direction of the pitch.

#### Scenario: Walk into a goal
- **WHEN** a player walks from the pitch into a goal
- **THEN** the player gets through between the posts and is stopped by the net

### Requirement: Streams have a beginning
A stream SHALL NOT begin or end on open ground: it SHALL begin at a spring, or lead through a pipe where it meets a road, unless it reaches other water or the edge of the map.

#### Scenario: Follow a stream upwards
- **WHEN** a player follows a stream up to its first point
- **THEN** there is a spring, a pipe, other water or the edge of the map

### Requirement: Springs are recognisable
A spring SHALL show clear water that visibly wells up and moves, rock with more water running out of it, stones and plants that follow the season, and a board that names it. No stones SHALL lie where its brook leaves.

#### Scenario: Visit a spring in summer
- **WHEN** a player stands at a spring in summer
- **THEN** rings move over its blue water, water runs from the rock, flowers grow beside it and the board says "Quelle"

#### Scenario: Visit a spring in winter
- **WHEN** a player stands at a spring while snow lies
- **THEN** there is snow on the stones, and steam rises from the open water

### Requirement: Season follows the date

The village SHALL show the season of the date in the village, which is the current date in Germany unless an admin set another, or the season that an admin chose.

#### Scenario: Play in January

- **WHEN** a player opens the game in January
- **THEN** the village looks wintry, with or without snow, and the place sign says "Winter"

#### Scenario: The season changes during the game

- **WHEN** the first of March begins in Germany while someone plays
- **THEN** the village changes to spring and the player stays in place

#### Scenario: An admin chose the season

- **WHEN** an admin chose summer and a player opens the game in January
- **THEN** the village looks like summer

### Requirement: Snow falls in winter

While snow lies in winter it SHALL snow in the village now and then, with pauses in between, and at other times it SHALL NOT, unless an admin chooses snow. All players SHALL see the same snowfall at the same time. The flakes SHALL be visible on snowy ground at every zoom.

#### Scenario: Play for a while in January

- **WHEN** a player plays for two hours in January while snow lies
- **THEN** it begins to snow and stops again

#### Scenario: Two players meet in the snow

- **WHEN** it snows for one player
- **THEN** it snows as hard for every other player outside

#### Scenario: Walk through the snow

- **WHEN** the player walks while it snows
- **THEN** the flakes fall in the village and do not move along with the player

#### Scenario: Play in July

- **WHEN** a player plays in July and no admin has chosen snow
- **THEN** it does not snow

### Requirement: Village is decorated for Christmas
From 1 December to 6 January the village SHALL have a Christmas tree near the start and wear chains of lights: on the roofs of most houses, on many garages and barns, on bushes, firs and potted firs in the gardens, and as a star on every street lamp. Many front doors SHALL carry a wreath or a garland. Reindeer of light SHALL stand in gardens, arches of light SHALL span some streets, a crib SHALL stand beside the Christmas tree and a pyramid SHALL turn in Uelzen. Some houses SHALL have a doll of Father Christmas or a large star at the wall, and nutcrackers SHALL stand in front of shops and inns. In the dark the lights SHALL shine on what is around them, and a house SHALL hide the lights of the houses behind it.

#### Scenario: Visit the village in Advent
- **WHEN** a player starts the game on 10 December
- **THEN** a Christmas tree with lights stands near the start and most houses in view have lights

#### Scenario: Walk through the village after dark
- **WHEN** a player walks along a street in the evening of 3 January
- **THEN** warm and coloured chains light up the roofs and walls, and a star shines on each street lamp

#### Scenario: Epiphany is over
- **WHEN** a player starts the game on 7 January
- **THEN** nothing that belongs to Christmas is left in the village, and only the decoration of the winter stays

### Requirement: Village celebrates New Year

On 31 December and 1 January the village SHALL show fireworks, most of them in the first hour of the new year, and SHALL be dark in that night. On 31 December a single villager SHALL come out now and then, light a rocket or a fountain and go in again: about one a minute in view until 21:00, more of them with every hour from then on, and none before 8:00. On 1 January groups of villagers SHALL stand together beside the streets of the village and light the rockets. Every rocket that no player sent up SHALL rise from such a villager or group. The groups SHALL stand at the same places for all players.

#### Scenario: Midnight

- **WHEN** the new year begins in Germany while someone plays in the village
- **THEN** many rockets rise from groups of people and burst over the village, and the game wishes a happy new year

#### Scenario: Early evening of New Year's Eve

- **WHEN** a player stands in the village at 18:00 on 31 December
- **THEN** about once a minute somebody comes out, lights a rocket or a fountain and goes in again

#### Scenario: Shortly before midnight

- **WHEN** a player stands at a street with houses at 23:45 on 31 December
- **THEN** a group of people is gathered nearby and waits, and only now and then one of them lights a rocket already

#### Scenario: Somebody lights a rocket

- **WHEN** a player watches a group after midnight
- **THEN** one of them puts a rocket into the crate in their middle and steps back, and the rocket rises from there

#### Scenario: Later on New Year's Day

- **WHEN** a player walks through the village in the afternoon of 1 January
- **THEN** some groups are still outside and light a rocket now and then

### Requirement: Streams look alive
Streams SHALL show shallow and deep water, natural banks and a current that moves in the direction of the real stream.

#### Scenario: Stand beside the Mühlbach
- **WHEN** a player stands at the Mühlbach
- **THEN** light drifts downstream over a bed with stones, between banks with plants

### Requirement: Bridges have sides
Where a path or street crosses a stream with room on both sides, the bridge SHALL have a handrail or a wall on each side and stay passable. A wall SHALL stand right beside the street, or beside its pavement, and reach over both banks.

#### Scenario: Cross a footbridge
- **WHEN** a player walks along a path over the Mühlbach
- **THEN** the player gets across between two handrails

#### Scenario: Look at the bridge at the Mühlhausener Hellweg
- **WHEN** a player stands where the stream passes below the way
- **THEN** a wall closes the way on both sides, and no water shows between wall and way

### Requirement: Bridges can be crossed
Every way that crosses a stream SHALL be passable on foot in both directions. Its sides and the water beside it SHALL still stop the character.

#### Scenario: Follow the Mühlpfad across the Mühlbach
- **WHEN** the player follows the Mühlpfad across a footbridge
- **THEN** the character reaches the other side without getting stuck

#### Scenario: Walk against the handrail
- **WHEN** the player walks against the side of a bridge
- **THEN** the character stays on the bridge

### Requirement: Buildings face their street
Drives, parked cars and front paths SHALL be on the side of a building where its street is, and the other side SHALL face a garden that a player can enter.

#### Scenario: Walk behind the houses of Heggeweg
- **WHEN** a player walks along the south side of the houses south of Heggeweg
- **THEN** there are terraces and gardens, and no garage doors, drives or cars

### Requirement: Turning circles are round
A turning circle SHALL be round, with a planted island in the middle that a car can drive around.

#### Scenario: Turn at the end of Heggeweg
- **WHEN** a player drives to the end of Heggeweg
- **THEN** the player can drive around an island with bushes

### Requirement: Hills are recognisable
Slopes SHALL be shown by soft light and shade, on meadows and fields and on the mini map, and SHALL NOT block the way. No lines, steps or banks SHALL be drawn across them.

#### Scenario: Walk up the Mühlhauser Berg
- **WHEN** a player walks up the slope of the Mühlhauser Berg
- **THEN** the ground is lit by its slope, and a board at the top shows the name and the height of the hill

#### Scenario: Look at a field on a slope
- **WHEN** a player looks at a field on a slope
- **THEN** only its plants, its furrows and the tracks of farm machines show on it, and no lines for the height

### Requirement: Hedges look grown
A hedge SHALL look like one plant from end to end, without lines between its pieces, and with an uneven top. Hedges in different places SHALL be of different kinds, and each kind SHALL suit the season.

#### Scenario: Look at a garden
- **WHEN** a player stands in front of a garden with a hedge
- **THEN** the hedge goes on without seams, also around corners, and its height varies

#### Scenario: Winter
- **WHEN** the season is winter
- **THEN** snow lies on top of the hedges, evergreen ones stay green and hornbeams keep their brown leaves

### Requirement: Walls look built in one piece
A garden wall, the wall of a bridge and a noise barrier SHALL each look like one wall from end to end, without lines between its pieces, and corners SHALL be closed. Walls that touch SHALL be of the same kind, and garden walls in different places SHALL be of different kinds.

#### Scenario: Look at a garden wall
- **WHEN** a player stands in front of a garden wall that runs at an angle or around a corner
- **THEN** its stones and its cover go on without seams, and only the wall as a whole has an outline

#### Scenario: Walk against a corner
- **WHEN** a player walks against the corner of a garden wall
- **THEN** the character does not get through

#### Scenario: Snow on a wall
- **WHEN** the season is winter
- **THEN** snow lies on top of the walls

### Requirement: Trees suit their place
Broad-leaved trees SHALL be of different kinds that fit where they stand, such as alders at the water, beeches and oaks in woods and fruit trees in gardens, and SHALL show the season of their kind.

#### Scenario: Walk along the Mühlbach
- **WHEN** a player walks along the Mühlbach
- **THEN** mostly alders and ashes stand beside the water

### Requirement: Streets are snowed over
While it snows in winter, the paved streets SHALL slowly turn white, and SHALL stay so until they are cleared or it rains. This SHALL also hold for weather that an admin chose. All players SHALL see the same snow on the streets.

#### Scenario: A long shower
- **WHEN** it snows for some minutes and a street is not cleared
- **THEN** more and more of the asphalt disappears under the snow

#### Scenario: Come back from a house
- **WHEN** a player leaves a house after some minutes of snow
- **THEN** the streets are as white as for a player who stayed outside

### Requirement: A nest for storks
The map SHALL have one pole with a stork nest on an open meadow near a stream.

#### Scenario: Follow the stream
- **WHEN** a player walks along the stream near the start
- **THEN** a pole with a nest stands on the meadow

### Requirement: The dairy farm looks like one
The farm in the Heerener Straße SHALL have the buildings that its aerial image shows, among them a round slurry tank, bunker silos and a cow barn, and SHALL have things of a farm in its yard. Nothing SHALL stand in the entrance of a barn that can be entered, and the vending machines at the farm SHALL stand side by side.

#### Scenario: Walk onto the farm
- **WHEN** the player walks onto the yard from the Heerener Straße
- **THEN** barns, slurry tank, silos, dung heap and bales stand around a yard of concrete

#### Scenario: Go into the cowshed
- **WHEN** the player walks up to the entrance of the cowshed
- **THEN** no bush or other thing stands in it

#### Scenario: Look at the vending machines
- **WHEN** the player stands in front of the vending machines in the Heerener Straße
- **THEN** both can be seen in full

### Requirement: Bimbergtal belongs to the map
The map SHALL reach south to beyond the motorway A 44 and show the Bimbergtal with its streams, woods, meadows and paths as OpenStreetMap and the aerial images have them. Places in the village SHALL keep their coordinates.

#### Scenario: Walk into the valley
- **WHEN** the player walks south from the village across the Werler Straße
- **THEN** paths lead through the valley past the dam to Gut Bimberg

#### Scenario: Continue an older game
- **WHEN** the player opens a game that was saved before the map grew
- **THEN** the character stands where they left it

### Requirement: The motorway crosses the valley
The A 44 SHALL be closed to players and cross the valleys on viaducts below which players can pass. A deck SHALL turn transparent while the player is below it, with the traffic on it.

#### Scenario: Walk below the viaduct
- **WHEN** the player walks below the viaduct
- **THEN** the deck and the vehicles on it turn transparent and the character stays visible

#### Scenario: Try to enter the motorway
- **WHEN** the player walks or drives towards the motorway
- **THEN** they cannot enter it

### Requirement: Gut Bimberg looks like an estate with horses
Gut Bimberg SHALL have its buildings around a yard, and fenced paddocks of sand with horses.

#### Scenario: Visit the estate
- **WHEN** the player walks onto the yard
- **THEN** they see the stables, the barns and the paddocks around it

### Requirement: Bushes are recognisable in winter

In winter, bushes SHALL carry snow on top and show their leaves below it, so that nobody takes them for heaps of snow.

#### Scenario: A bush in the snow

- **WHEN** the season is winter
- **THEN** a bush shows green leaves under a cap of snow

### Requirement: Houses have bins and decorated gardens
Most houses SHALL have bins beside them, and gardens SHALL be decorated with things such as gnomes, bird houses and ponds. Neither SHALL stand on streets, pavements, paths, drives or in front of doors, except for bins that are put out at the kerb for the garbage truck. All players SHALL see the same things.

#### Scenario: Walk along a street of the village
- **WHEN** a player walks past the houses while no garbage truck is due
- **THEN** bins stand at most of them, and the pavement, the drives and the doors are free

#### Scenario: Walk past a garden lantern at night
- **WHEN** a player passes a garden with a lantern at night
- **THEN** the lantern lights its surroundings

### Requirement: Rows of garages have one row of roofs
Garages that stand one directly behind the other SHALL show their roofs side by side without walls between them; only the garage at the front SHALL show its wall and gate.

#### Scenario: Look at a garage yard
- **WHEN** a player looks at a row of garages that runs from north to south
- **THEN** the row shows one roof after the other and a single wall with a gate at its southern end

### Requirement: Beds stay beds in winter
A vegetable bed SHALL be recognisable as a bed in every season.

#### Scenario: Snow in the garden
- **WHEN** it is winter
- **THEN** a vegetable bed shows rows under snow with earth between them

### Requirement: Pools and trampolines look real
Pools SHALL be let into the ground and SHALL NOT cast a shadow. They SHALL have different shapes, such as round, oval, kidney-shaped, rectangular and L-shaped, and a pool SHALL have the same shape for all players. In winter a sheet SHALL cover them, with snow on it only while snow lies. Trampolines SHALL stand on legs and have upright poles with a net all around.

#### Scenario: Look at a pool in summer
- **WHEN** a player stands at a pool in summer
- **THEN** it lies level with the lawn, without a shadow around it

#### Scenario: Compare pools
- **WHEN** a player walks past the pools of several gardens
- **THEN** they have different shapes

#### Scenario: Look at a trampoline
- **WHEN** a player stands in front of a trampoline
- **THEN** a net on upright poles surrounds the mat

### Requirement: Low things do not show above roofs
A thing of a garden that is lower than a house SHALL NOT stand so close behind a building that only its top shows above the roof.

#### Scenario: Look at a house from the front
- **WHEN** a player looks at a house
- **THEN** no table, clothes line, shed or bed seems to stand on its roof

### Requirement: Parked cars stand on paved ground
A car that the map parks at a garage SHALL stand on its drive, not on a lawn.

#### Scenario: Garage with its gate on the far side
- **WHEN** no drive leads behind such a garage
- **THEN** no car is parked behind it

### Requirement: Trees and hedges look leafy
The crowns of trees and the hedges SHALL consist of overlapping tufts of leaves or needles with light from the top left and shade below, without a visible grid. Trunks SHALL show the bark of their kind.

#### Scenario: Stand below an oak
- **WHEN** a player stands beside an oak in summer
- **THEN** its crown has light and dark parts with an edge of leaves, and its trunk has furrowed bark

#### Scenario: Look at a spruce in winter
- **WHEN** a player looks at a spruce in winter
- **THEN** snow lies on its boughs, and green needles show below it

### Requirement: Ways out of the map are closed

Every street, track and path that leads out of the map, except the motorway, SHALL be closed near the rim by a building site, a police road block, a fallen tree or boards, and neither players nor vehicles SHALL get through on the way itself. Between Mühlhausen, Uelzen and Unna no street SHALL be closed.

#### Scenario: Drive towards Unna

- **WHEN** a player follows the Werler Straße to the west
- **THEN** the street leads on into the town without a building site

#### Scenario: Leave the village on another street

- **WHEN** a player follows any street to the rim of the map
- **THEN** something that closes it stands across the street

### Requirement: Somebody explains the closure
At building sites, police road blocks and fallen trees a worker, a police officer or a forester SHALL stand, and SHALL turn to a player who comes near and say why it does not go on.

#### Scenario: Walk up to a police road block
- **WHEN** a player comes near the police officer
- **THEN** the officer looks at the player and says that nobody can pass at the moment

### Requirement: A lake lies south of the Werler Straße
The map SHALL have a lake about 600 metres across south of the Werler Straße, with an island, a beach, a path all around, a jetty and a slipway. A road SHALL lead to a car park and to the slipway with room to turn a car with a trailer. Beside it SHALL be a loop with a bus stop on which buses turn. Places in the village SHALL keep their coordinates.

#### Scenario: Drive to the lake
- **WHEN** the player drives from the village along the Werler Straße and turns off to the lake
- **THEN** they reach the car park and can back down the slipway to the water

#### Scenario: Walk around the lake
- **WHEN** the player follows the path along the shore
- **THEN** it leads all the way around the lake

#### Scenario: Continue an older game
- **WHEN** the player opens a game that was saved before the map grew
- **THEN** the character stands where they left it

### Requirement: The lake freezes in winter

In winter the lake SHALL be covered with ice on which people can walk. Cars and other vehicles SHALL stay off it, and nobody can fish there. A player on foot SHALL glide on a little on the ice after stopping and when changing direction, further after sprinting, and SHALL NOT get faster than on land.

#### Scenario: Step onto the ice

- **WHEN** it is winter and the player walks from the shore onto the lake
- **THEN** they walk on the ice

#### Scenario: Drive towards the ice

- **WHEN** it is winter and the player drives a car towards the lake
- **THEN** the car stops at the shore

#### Scenario: Summer

- **WHEN** it is not winter
- **THEN** the lake is open water that nobody can walk on

#### Scenario: Stop on the ice

- **WHEN** the player walks on the ice and lets go
- **THEN** the character glides on for a few metres with still legs and then stands

#### Scenario: Turn on the ice

- **WHEN** the player walks on the ice and turns to another direction
- **THEN** the character drifts on for a moment before it goes the new way

#### Scenario: Stop on land

- **WHEN** the player walks on land and lets go
- **THEN** the character stops at once

### Requirement: A building site keeps the place of Lünern free
In the north-east, where Lünern lies in reality, the map SHALL show a fenced building site with unfinished houses, cranes and a board that names Lünern. Cars SHALL NOT be able to enter it.

#### Scenario: Reach the building site
- **WHEN** the player follows the Lünerner Bahnhofstraße to the east
- **THEN** the street ends at the fence, beside a board that says that Lünern is being built here

### Requirement: A station stands beside the village
At the level crossing of the Mühlhausener Hellweg the map SHALL have a small brick station with a platform beside each track, a canopy, a clock and a forecourt with parking. Both platforms SHALL be reachable on foot and the parking by car. The station SHALL be a place on the maps to which one can navigate.

#### Scenario: Walk to the train
- **WHEN** the player walks from the Mühlhausener Hellweg to the station
- **THEN** they can step onto both platforms

#### Scenario: Look for the station
- **WHEN** the player opens the map of the village
- **THEN** the station is marked on it

### Requirement: A railway loop leads around the village
The map SHALL have a railway track that leaves the main line, leads around the village and comes back to the main line. No building SHALL stand in its way, and it SHALL cross streams on small bridges.

#### Scenario: Look at the map
- **WHEN** the player opens the map of the village
- **THEN** the track is drawn as a closed loop around the village

### Requirement: A second station stands in the north
Beside the Heerener Straße north of the village the map SHALL have the station Mühlhausen Nord with a platform at each of its two tracks, a building that bears its name, a square and a car park. Both platforms SHALL be reachable on foot. It SHALL be a place on the maps to which one can navigate.

#### Scenario: Walk to the station
- **WHEN** the player walks from the Heerener Straße to the station
- **THEN** they can step onto either platform

### Requirement: Pipes stand in their stream
Where a stream leads into or comes out of a pipe, a wall SHALL stand across the end of the water, with the opening of the pipe towards the water and wings along both banks. The water SHALL NOT show behind the wall, and no footpath SHALL end at the wall or be narrowed by it.

#### Scenario: Look at the pipe at the Mühlbach
- **WHEN** a player stands beside the footpath where the Mühlbach comes out of its pipe
- **THEN** the water flows out of the opening in the wall, and the path runs over the pipe

#### Scenario: Walk against the wall
- **WHEN** a player walks against the wall of a pipe
- **THEN** the character stops in front of it

### Requirement: Signs stand beside the street
Place name signs, street name signs, traffic signs, bus stops and traffic lights SHALL stand beside the street, and neither in water nor on a way. Where there is room, they SHALL stand there with their whole width, and their boards SHALL NOT hang over the street. Traffic signs SHALL stand at the edge of their street, behind the pavement if there is one, on the right-hand side for the traffic they are meant for, and SHALL NOT stand behind the fence of a garden.

#### Scenario: Drive into the village
- **WHEN** a player drives past a place name sign
- **THEN** both posts of the sign stand beside the street, and the car passes without touching it

#### Scenario: Look at a junction
- **WHEN** a player stands at a junction with a street name sign
- **THEN** the post stands beside both streets

#### Scenario: A street with gardens
- **WHEN** a player walks along a street with a traffic sign
- **THEN** the sign stands between the street and the gardens

### Requirement: Traffic signs look like the real ones
Traffic signs SHALL have the shape, the colours and the symbols of the German road traffic regulations. Figures and names on signs SHALL be readable and look the same in every browser.

#### Scenario: Read the signs
- **WHEN** a player looks at a warning sign, a speed limit, a stop sign or the sign of a bus stop
- **THEN** they recognise the real German sign

#### Scenario: Signs with small figures
- **WHEN** a player looks at the sign of a home zone, of road works, of a zebra crossing, of children or of walkers
- **THEN** arms, legs, wheels and stripes can be told apart

#### Scenario: The X of right before left
- **WHEN** a player looks at the sign for right before left
- **THEN** its X is the same on both sides and lies in the middle of the white triangle

### Requirement: Lamps and signs leave the pavement free
Street lamps SHALL stand behind the pavement and not in its middle wherever there is room. A lamp or a sign SHALL stop a player only at its post.

#### Scenario: Walk past a lamp
- **WHEN** a player walks along a pavement with street lamps
- **THEN** they pass each lamp without leaving the pavement

#### Scenario: A sign near a tree
- **WHEN** a tree stands at the edge of the road near a traffic sign
- **THEN** the tree does not hide the sign

#### Scenario: A street without lamps
- **WHEN** a player walks up the northern part of the street Mühlhauser Berg
- **THEN** no street lamps stand there, as in reality

### Requirement: Snow comes and goes in winter

In winter snow SHALL lie in the village for some days, melt for one day, and then stay away for some days. From 23 December to 2 January it SHALL always lie. All players SHALL see the same at the same time. While there is no snow, grass SHALL be pale, trees SHALL be bare, and no snow SHALL lie on roofs, hedges, walls and plants. The lake SHALL stay frozen all winter.

#### Scenario: Two weeks in January

- **WHEN** a player looks into the village every day for two weeks in January
- **THEN** there are days with snow and days without

#### Scenario: Thaw

- **WHEN** the snow melts
- **THEN** patches of snow lie on the grass, while roofs, paths and streets are free

#### Scenario: Christmas

- **WHEN** a player opens the game on Christmas Eve
- **THEN** snow lies on the village

#### Scenario: Skate without snow

- **WHEN** no snow lies in winter
- **THEN** people skate on the frozen lake, and the hut sells hot cocoa

### Requirement: Some street lamps carry posters
Single street lamps SHALL carry a small advertising poster, the same lamps for all players. The posters SHALL advertise what there is in the game, SHALL suit the season and SHALL NOT show real brands. They SHALL NOT hang over a street, and the same poster SHALL NOT hang twice close together. Every ten minutes another poster SHALL hang on each of these lamps, but a poster SHALL NOT change while the player can see its lamp.

#### Scenario: Walk along a street
- **WHEN** a player walks through the village
- **THEN** a poster hangs on a street lamp now and then, while most lamps have none

#### Scenario: Winter
- **WHEN** it is winter in the village
- **THEN** posters advertise sledging and cocoa, and none advertises boats or bathing

#### Scenario: Christmas
- **WHEN** the street lamps wear their Christmas stars
- **THEN** star and poster can both be seen

#### Scenario: Come back later
- **WHEN** a player comes back to a lamp after a quarter of an hour
- **THEN** another poster hangs there

#### Scenario: Stay at a lamp
- **WHEN** a player stands at a lamp with a poster for a quarter of an hour
- **THEN** the poster stays until the lamp is out of view

### Requirement: Posters can be read from close by
Whoever stands on foot at a street lamp with a poster SHALL be able to look at the poster large, with a picture, a text and the place it is about. It SHALL fit on every screen, and a button, a touch beside it or any key SHALL close it.

#### Scenario: Look at a poster
- **WHEN** a player stands at a lamp with a poster and chooses "Ansehen"
- **THEN** the same poster fills the screen as far as it fits

#### Scenario: Walk on
- **WHEN** the player presses a key to walk while a poster is shown
- **THEN** the poster closes

### Requirement: Posters announce feasts
From two weeks before a feast until its end, every second street lamp with a poster SHALL announce it with its date. With each change of the posters, the announcement SHALL move to the other lamps. Seen large, it SHALL say when and where the feast is, and SHALL offer the way there.

#### Scenario: Before a feast
- **WHEN** a player looks at the poster of a feast and chooses "Hinführen"
- **THEN** the navigation leads to the place of the feast

#### Scenario: Three weeks before
- **WHEN** the next feast is more than two weeks away
- **THEN** no poster announces it

### Requirement: Industrial estate looks like one
The map SHALL show the industrial estate south of the village with its halls, offices, yards and car parks where the aerial images have them. Halls SHALL show gates, docks or offices on their front, and the yards SHALL hold goods and vehicles of trade.

#### Scenario: Walk past the logistics centre
- **WHEN** a player walks along the yard of the logistics centre
- **THEN** lorries and trailers stand at its docks, and pallets and containers stand in the yard

#### Scenario: Visit the estate at night
- **WHEN** it is night
- **THEN** some windows of the offices and the lamps over the gates are lit

#### Scenario: Drive through a car park
- **WHEN** a car follows a lane through a car park of the estate
- **THEN** no parked car stands on the lane

### Requirement: Large buildings stay visible
A building SHALL be shown as long as any part of it is in view, however large it is.

#### Scenario: Stand at the northern end of a hall
- **WHEN** the southern end of a long hall is out of view
- **THEN** its roof is still shown

### Requirement: Avenues line the country roads
The Heerener Straße outside the village, the Mühlhauser Berg, the Nordlünerner Straße and the Uelzener Dorfstraße SHALL have rows of trees where the aerial images show them. Except for the Uelzener Dorfstraße, these roads SHALL have a white line along each edge, none in the middle and no street lamps between the fields.

#### Scenario: Drive over the Mühlhauser Berg
- **WHEN** a player drives from the village towards Lünern
- **THEN** a row of trees stands on the southern side of the road, and a white line runs along each edge

### Requirement: Photographed houses have their real look
Houses along the Bruchstraße, Heerener Straße, Uelzener Dorfstraße and Werler Straße that street photos show SHALL have the walls, roof and storeys seen there, including another material above the ground floor or in the gable. Where a photo is older than the aerial image and they differ, the aerial image SHALL count. Giving houses their look SHALL NOT add, move or remove a building.

#### Scenario: Walk through the centre
- **WHEN** a player stands at the bend of the Bruchstraße
- **THEN** the corner house has brick on the ground floor and timber framing above, the villa beside it has a red hipped roof, and a wooden shelter stands at the bus stop

### Requirement: The roadside follows the street photos

The railway underpass at the Heerener Straße SHALL have concrete walls with red and white warning stripes, and its northern traffic light the sign for priority over oncoming traffic. Zebra crossings SHALL have blue and white posts. Guard rails and wooden poles SHALL stand along the Werler Straße, a steel railing at the Heerener Straße, and yellow direction signs at two junctions. None of them SHALL stand on a street.

#### Scenario: Drive through the underpass

- **WHEN** a player comes from the village to the narrow underpass
- **THEN** the sign for priority hangs above the traffic light, and red and white stripes mark the concrete walls

#### Scenario: Drive along the Werler Straße

- **WHEN** a player drives along the Werler Straße
- **THEN** wooden poles stand on its northern side, and a guard rail runs along it near the stream

### Requirement: Roofs follow the aerial images
Every house, hall and barn that the aerial images show SHALL have the roof colour seen there, also in the east of the map and where the automatic reading was wrong, and SHALL carry solar panels if they can be seen. Where the front of a house is known from a street photo and from the aerial image, its own entry SHALL count.

#### Scenario: Visit the industrial estate
- **WHEN** a player walks past the halls in the south of the village
- **THEN** the roofs that are covered with solar panels on the aerial image carry them in the game

#### Scenario: Look at a red roof
- **WHEN** a house has red tiles on the aerial image
- **THEN** its roof in the game is red and not brown or grey

### Requirement: Streets and gardens look like on the street photos
Pavements SHALL be made of asphalt with a light kerb where street photos show it, and of slabs elsewhere. Parking bays, hatched areas and the circle of the small roundabout SHALL be painted on the streets, a broken line SHALL cross the mouth of each side street of a through road, and the line in the middle SHALL be missing where the photos show none. Speed limits, warning signs, no stopping and priority signs SHALL stand where the photos show them, and the crossroads at the Werler Straße SHALL have seven traffic lights. Cut hedges, walls and fences SHALL line the photographed gardens, and single houses SHALL have a balcony. The street lamps SHALL stay as they are.

#### Scenario: Walk along the Bruchstraße
- **WHEN** a player walks through the centre
- **THEN** the pavement is made of asphalt, white corners mark the parking bays, and a cut hedge runs along the garden

#### Scenario: Walk through a street without photos
- **WHEN** a player walks along the Heggeweg
- **THEN** the pavement is made of slabs as before

### Requirement: Uelzen belongs to the map

West of Mühlhausen the map SHALL show the district Uelzen with its streets, railway lines, waters, woods, fields and buildings at their real position. The streets SHALL lead there without a gap, and everything in Mühlhausen SHALL keep its place. Signs at the entrance SHALL bear the name Uelzen.

#### Scenario: Drive to Uelzen

- **WHEN** a player follows the Uelzener Dorfstraße from Mühlhausen to the west
- **THEN** they reach the middle of Uelzen, and the display names the street they are on

#### Scenario: Load an older game

- **WHEN** a player loads a game that was saved before Uelzen was built
- **THEN** the character stands where it stood

### Requirement: Houses in Uelzen follow street photos

Houses along the Uelzener Dorfstraße and the Twiete that can be recognised on street photos SHALL have the walls, storeys and roof seen there. Where the newer aerial images differ, they SHALL count.

#### Scenario: Look at the old farmhouse

- **WHEN** a player comes to the Uelzener Dorfstraße near the Holtmanns Gasse
- **THEN** a half-timbered house with brick stands beside the street

### Requirement: A station stands in Uelzen

Beside the level crossing of the Twiete the map SHALL have the station Uelzen with a platform at each track, a building that bears its name, a square and a car park. It SHALL be a place on the maps to which one can navigate.

#### Scenario: Navigate to the station

- **WHEN** a player chooses "Bahnhof Uelzen" on the map
- **THEN** the way leads to its square

### Requirement: Uelzen has its farms and its playground

The two farms in the middle of Uelzen SHALL have barns around a yard where the aerial images show them. The playground north of the Uelzener Hellweg SHALL have play equipment on its patches of sand. Houses in Uelzen SHALL have solar panels where the aerial images show them, and nothing in Mühlhausen SHALL move.

#### Scenario: Visit the farm at the Twiete

- **WHEN** a player walks up the Twiete to the Uelzener Dorfstraße
- **THEN** brick barns stand around a sandy yard, and cows graze on the pasture beside it

#### Scenario: Visit the playground

- **WHEN** a player comes to the green north of the Uelzener Hellweg
- **THEN** a climbing tower, a slide, swings, a seesaw and a roundabout stand there on sand

### Requirement: A power line passes Uelzen

West of Uelzen, masts of steel SHALL stand where the aerial images show them, with cables from one to the next. The cables SHALL pass above everything that stands on the ground, and the line SHALL end in the substation in the south.

#### Scenario: Walk below the cables

- **WHEN** a player walks along the railway west of Uelzen
- **THEN** they pass below cables that hang from mast to mast

### Requirement: Halls that the map data lack stand in the village

Large halls and barns that the aerial images show and OpenStreetMap lacks SHALL stand at their real place with the colour of their roof. They SHALL be added without moving or renumbering any other building. Buildings that are gone on the aerial images SHALL stay out.

#### Scenario: Look at the hall with solar panels

- **WHEN** a player walks to the meadow north of the Werler Straße
- **THEN** a hall with solar panels on its roof stands there

#### Scenario: Load an older game

- **WHEN** a player loads a game that was saved before the halls were built
- **THEN** every house has the look and the number that it had

### Requirement: A large railway loop joins all stations

The line to Hamm SHALL be connected to the main line in the west of Uelzen and to the station Mühlhausen Nord in the north, so that two tracks lead in a closed loop by way of Mühlhausen, Uelzen and Mühlhausen Nord. No building SHALL stand in its way, and it SHALL stay within the map. The main line and the line to Hamm SHALL also lead out of the map.

#### Scenario: Look at the map
- **WHEN** the player opens the map of the village
- **THEN** the tracks are drawn as a closed loop around both villages

### Requirement: Cabinets and letterboxes leave the pavement free
Grey cabinets and letterboxes SHALL stand beside the pavement, not on it.

#### Scenario: Walk along the Heerener Straße
- **WHEN** a player walks along the pavement past a cabinet
- **THEN** the whole width of the pavement is free

### Requirement: The island at the Bruchstraße has a tree and a mine cart
On the island where the Bruchstraße meets the Heerener Straße there SHALL be a tree and, at the wide southern end, a mine cart as a memorial, and no fence. Each of the two SHALL stand in a bed whose plants change with the seasons. Between the beds a passage with its own paving SHALL lead across the island.

#### Scenario: Come to the junction
- **WHEN** a player reaches the island
- **THEN** the tree and, south of it, the mine cart are to be seen, each in a bed

#### Scenario: Cross the street
- **WHEN** a player crosses the island between the tree and the mine cart
- **THEN** the way leads over red clinker, and no plant stands on it

### Requirement: One-way streets have no line in the middle

The map SHALL tell which streets are one-way and in which direction. It SHALL NOT draw a line in the middle of those with a single lane.

#### Scenario: Arms beside the island

- **WHEN** a player stands on the island in the Heerener Straße
- **THEN** neither of the two arms beside it has a broken line in the middle

### Requirement: Village is decorated through the winter
From 1 December to the end of February the village SHALL be decorated for the winter, whether snow lies or not: with fires and seats, lanterns, tubs with green and firewood beside houses, sledges and skis at their walls, feeders for birds and lights wound around trees. After Epiphany a snowflake SHALL shine on every street lamp, and wreaths without Christmas colours SHALL hang on many doors. While snow lies there SHALL also be snowmen, igloos, icicles and lights of ice; the snowmen SHALL be of different sizes, from as small as a child to a little larger than an adult. Everything SHALL stand in the same places for all players, in Mühlhausen and in Uelzen, and SHALL leave doors, streets, feasts and the places of vehicles free.

#### Scenario: Walk through the village in February
- **WHEN** a player walks through the village in the evening of 10 February and no snow lies
- **THEN** snowflakes shine on the street lamps, lanterns and fires burn, and there is no snowman

#### Scenario: Snow lies
- **WHEN** snow lies in January
- **THEN** snowmen and igloos stand in gardens, and icicles hang from many roofs

#### Scenario: The snow melts
- **WHEN** the snow melts while a player stands beside an igloo
- **THEN** the igloo is gone, and the player can walk where it stood

#### Scenario: Spring begins
- **WHEN** a player starts the game on 1 March
- **THEN** no decoration is left

### Requirement: Path from In den Bruchgärten to the sports ground

The map SHALL continue the track west of the street In den Bruchgärten as a path through the wood to the corner of the sports ground, with a small bridge over the Mühlenbach.

#### Scenario: Walking to the sports ground

- **WHEN** a player walks along the path from the end of the track
- **THEN** they cross the Mühlenbach on a small bridge between two handrails
- **AND** they reach the sports ground without anything in their way

### Requirement: No field track south of the Uelzener Dorfstraße

The map SHALL leave out the field track that led from the Uelzener Dorfstraße at x 97 into the field to the south.

#### Scenario: Looking at the field

- **WHEN** a player stands in the field at x 92, y 1026
- **THEN** there is field all around them and no track

### Requirement: Houses leave the pavement free

No house, garage or hall SHALL reach over the edge of a pavement, also not with a corner where the street runs at a slant.

#### Scenario: Along the Heerener Straße

- **WHEN** a player walks along the pavement of the Heerener Straße past a house
- **THEN** the whole width of the pavement is free

### Requirement: Paths end at the edge of a track

A paved path that leads to a track of sand SHALL end at its edge, and the track SHALL run on without a break. Ways that the aerial images show as one track SHALL have one width and one surface.

#### Scenario: Along the Mühlpfad

- **WHEN** a player walks along the Mühlpfad past the paths of the houses
- **THEN** the sand runs on, and no paving lies on it

#### Scenario: At the western end of the Twiete

- **WHEN** a player comes up the track from the south to the Twiete
- **THEN** the track turns east in the same width, and the paved path in the west ends at its edge

### Requirement: Grass beside the Twiete

Between the Twiete and the cycle path along the railway there SHALL be a strip of grass all the way, as wide as the aerial images show it.

#### Scenario: Ride along the cycle path

- **WHEN** a player rides along the cycle path south of Uelzen's station
- **THEN** a strip of grass about two metres wide lies between the path and the street

### Requirement: Fire pond is fenced

The pond at the Dreishofstraße that holds water for the fire brigade SHALL have a fence all round that nobody walks through.

#### Scenario: Walk to the pond

- **WHEN** a player walks towards the pond from any side
- **THEN** the fence stops them before the water

### Requirement: The town of Unna belongs to the map

West of Uelzen the map SHALL show the town of Unna from its old town to Uelzen with its streets, railway lines, waters, parks and buildings at their real position. Everything in Mühlhausen and Uelzen SHALL keep its place.

#### Scenario: Drive to the market place

- **WHEN** a player drives from Mühlhausen to the west
- **THEN** they reach the ring around the old town of Unna without a break, and the display names the street they are on

#### Scenario: Load an older game

- **WHEN** a player loads a game that was saved before Unna was built
- **THEN** the character stands where it stood, and painted houses are still the same houses

### Requirement: The old town looks like a town

Streets for pedestrians and squares in the old town SHALL be paved. Houses there SHALL stand in rows along the street as town houses, some of them half-timbered, and not as halls or as village houses with a garden around them. At least 95 of 100 buildings of the map data with 30 square metres or more SHALL stand in the old town.

#### Scenario: Stand on the market place

- **WHEN** the player stands on the market place
- **THEN** they see paving, town houses around it, the fountain with the donkey and the tower of the Stadtkirche nearby

### Requirement: Known places of Unna are recognisable

Market place, Stadtkirche, station, town hall, police station, hospital, Lindenbrauerei, Kreishaus, Kurpark and ambulance station SHALL stand at their real position, SHALL look different from ordinary houses and SHALL be among the places that the navigation leads to.

#### Scenario: Navigate to the police station

- **WHEN** a player chooses the police station of Unna on the large map
- **THEN** the navigation leads there, and the building can be told by its look

### Requirement: The shopping centre of Unna looks like one

Beside the station of Unna the map SHALL show the shopping centre with several storeys: shops at the bottom, decks of a car park above them and cars on its roof. Where the drive ends in the north-west there SHALL be the way into the car park, and the round end in the east SHALL have the main entrance. In front of it there SHALL be paving instead of a meadow. No building SHALL get another number because of it.

#### Scenario: Come from the pedestrian area

- **WHEN** a player walks from the Bahnhofstraße to the eastern end of the centre
- **THEN** they stand on a paved square in front of the main entrance, which a sign names

#### Scenario: Drive up to the car park

- **WHEN** a player drives from the Kantstraße up the drive along the centre
- **THEN** the road is free as far as the gate of the car park, which a sign names

#### Scenario: Find it on the map

- **WHEN** a player looks for the shopping centre on the large map
- **THEN** it is among the places, and the way leads to its main entrance

### Requirement: Outdoor furniture is put away in winter

All winter, with snow and without, movable outdoor furniture of gardens, inns and the beach SHALL be stacked, folded up, pushed together or covered, and parasols SHALL be closed. Snow SHALL lie on it only while there is snow. Where it takes less room than in summer, players SHALL be able to walk there. Public benches SHALL stay usable.

#### Scenario: Look into a garden in winter

- **WHEN** a player looks at the table of a garden in January
- **THEN** its chairs are stacked or below a sheet, and no parasol is open

#### Scenario: Beach in winter

- **WHEN** a player comes to the beach of the lake in winter
- **THEN** the beach chairs stand together, covered, and the places where they stand in summer are free

#### Scenario: Spring comes

- **WHEN** winter is over
- **THEN** the furniture stands as before

#### Scenario: Sit on a bench

- **WHEN** a player sits down on a public bench in winter
- **THEN** that works as in summer

### Requirement: The station of Unna has covered platforms

East of its station building Unna SHALL have two platforms with roofs through which one sees trains and people, one of them joined to a paved square in front of the station. No building SHALL stand on its through tracks, and gravel SHALL lie between the tracks there.

#### Scenario: Walk to the train

- **WHEN** a player walks from the Bahnhofstraße over the square
- **THEN** they reach the platform without crossing a track, and see the train through the roof

### Requirement: Unna has its bus station
Beside the railway station of Unna the map SHALL show the bus station: a long paved platform between the two ways of the buses, with a roof along it, benches and a clock, and a yard in the east where buses stand. People SHALL be able to walk on the platform and below the roof.

#### Scenario: Wait for the bus
- **WHEN** the player stands on the platform of the bus station
- **THEN** they see the roof, the sign of the stop "Bahnhof Unna" and people who wait there, and no meadow

### Requirement: Roundabouts of Unna lead round
The roundabouts at the Kantstraße and the Hammer Straße SHALL join the streets that end there, and all who drive by themselves SHALL go round them anticlockwise.

#### Scenario: From the station to the Kreishaus
- **WHEN** a bus comes from the south on the Kantstraße and goes to the Kreishaus
- **THEN** it drives round the roundabout and on into the Friedrich-Ebert-Straße

### Requirement: Roofs of deep houses are not stretched

No slope of tiles on a house SHALL be much deeper than on a house of usual size. A house that reaches further back SHALL have a second slope behind its ridge, a large block SHALL have slopes around a flat middle, and a long house with its gable to the street SHALL have a lower part behind its front roof. Large flat roofs SHALL carry domes of glass, vents or joints.

#### Scenario: Look at a large block in Unna

- **WHEN** the player comes to the block at the Klosterstraße that is over 50 m deep
- **THEN** a row of tiles of usual depth lies above its front, and behind it lies a flat roof with tiles around it

#### Scenario: Look at a long house with its gable to the street

- **WHEN** the player sees a house that is three times as long as wide
- **THEN** its tiled roof ends after some metres and a lower part of the house goes on behind it

### Requirement: The yard of the ambulance station is free

No tree or bush SHALL stand in front of the gates of the ambulance station, and a paved drive SHALL lead from its yard to the Bundesstraße.

#### Scenario: Drive out

- **WHEN** a player drives an ambulance from a gate to the Bundesstraße
- **THEN** nothing stands in the way

### Requirement: The ring around the old town of Unna

The ring around the old town of Unna SHALL be a one-way street that is driven against the clock. White lines SHALL part its lanes: two, and three where the aerial images show three. Signs SHALL say at its junctions which way to turn and where not to enter.

#### Scenario: Look at the ring

- **WHEN** the player looks at the Ostring north of the Wasserstraße
- **THEN** a broken line parts its two lanes, and the stop line goes across both of them

### Requirement: The tunnel below the town hall

Between the Ringtunnel and the Kantstraße the ring SHALL lead through a tunnel, with a ramp and walls at both ends. The town hall and the old post office SHALL stand above it, on a square for those on foot. Nobody SHALL get from the square onto the ramps, or the other way round, without going around the walls.

#### Scenario: Walk over the tunnel

- **WHEN** the player walks from the fountain in front of the town hall to the north
- **THEN** they cross the tunnel on the square, and no street is in their way

### Requirement: Crossings at traffic lights in Unna

Where traffic lights in the town let people cross, two broken lines SHALL show where to walk. There SHALL be no zebra crossing and no sign for one.

#### Scenario: Look at a junction with lights

- **WHEN** the player looks at the junction of Ostring and Wasserstraße
- **THEN** broken lines lead across the streets, and no signs for zebra crossings stand there

### Requirement: The small parks of Unna invite to stay

The park at the Morgenstraße SHALL have a flower bed with slabs around it, and benches on both sides that face the bed. The Stadtgarten SHALL have winding paths, a round place with a flower bed, trees in loose groups and benches beside its paths. The flowers SHALL follow the seasons. No bench SHALL stand on a street or out of reach.

#### Scenario: Rest at the Morgenstraße

- **WHEN** a player comes to the park at the Morgenstraße in summer
- **THEN** they see flowers in the middle and benches in two rows beside them, and can sit down on each

#### Scenario: Walk through the Stadtgarten

- **WHEN** a player walks from the Bahnhofstraße through the Stadtgarten
- **THEN** a path leads them by way of the round place to the Morgenstraße

### Requirement: The fountain at the town hall of Unna plays

The fountain at the Rathausplatz SHALL have a large basin and two bowls, over which water visibly runs. In winter with snow it SHALL stand still under ice and snow. Nobody SHALL be able to walk through it.

#### Scenario: Stand before the fountain

- **WHEN** a player stands before the fountain in summer
- **THEN** its water moves, and benches and flowers stand around it

### Requirement: A tunnel leads to the platforms of Unna

From the square in front of the station of Unna a tunnel for pedestrians SHALL lead below the tracks, with steps up to each platform. Railings SHALL close the platforms towards the square and the street. Whoever walks through the tunnel SHALL be seen in it.

#### Scenario: Walk to the far platform

- **WHEN** a player walks from the square into the tunnel and up the steps at its end
- **THEN** they stand on the northern platform without having crossed a track

#### Scenario: Try it from the street

- **WHEN** a player walks from the square or the street straight towards a platform
- **THEN** a railing stops them

### Requirement: The platforms of Unna hold the steps of the tunnel

The platform of Unna at the square SHALL be at least six metres deep, and the far one SHALL be an island between two tracks with an edge on both sides. The steps of the tunnel SHALL come up inside each platform between low walls with railings, and the platform SHALL lead past them on both sides.

#### Scenario: Come up the steps

- **WHEN** a player walks up the steps from the tunnel
- **THEN** they stand in the middle of the platform and can walk on along it

### Requirement: Fences keep people off the tracks of Unna

A fence SHALL stand between the tracks of the station of Unna and the square, the street and the ground north of the tracks. Sidings SHALL end at buffer stops.

#### Scenario: Try it from the street

- **WHEN** a player walks from the square or the street towards the tracks
- **THEN** a fence stops them

### Requirement: Fences have no holes
Fences, hedges and walls SHALL stop whoever walks against them along their whole length. Gardens, yards and meadows SHALL be entered through an opening that can be seen, and no door that can be used SHALL be closed in by fences.

#### Scenario: Walk along a garden fence
- **WHEN** the player walks against a fence again and again while going along it
- **THEN** they stay on their side until they come to its end or to an opening

#### Scenario: Visit a house behind a fence
- **WHEN** the garden of a house is fenced all round
- **THEN** an opening in the fence leads to its door

### Requirement: Car parks of Unna have bays

Car parks in the town of Unna SHALL show bays with lines, and the cars parked there SHALL stand in bays, in rows. The large car parks at the hospital, at the Kantstraße and at the Schulstraße SHALL be car parks. No parked car of the town SHALL stand on a lawn.

#### Scenario: Look at a car park

- **WHEN** a player comes to the car park at the Schulstraße
- **THEN** they see asphalt with white lines, and cars that stand side by side between them

### Requirement: The inner city of Unna is built of stone

Inside the old wall of Unna the yards between the houses SHALL be paved, but for those that are gardens in reality. No trampoline, pool, shed or vegetable bed SHALL stand in a paved yard. The lanes inside the wall SHALL be cobbled.

#### Scenario: Walk through a lane of the old town

- **WHEN** a player walks from the market into a side lane
- **THEN** the lane is cobbled, and the yards beside it are paved, with trees and planters

### Requirement: Paving is not all alike

Paved ground and cobbles SHALL show irregularities: patches where the stones are laid in another pattern or are of another tone, and sparse weeds in the joints, but none in winter. The squares of the inner city of Unna SHALL show a pattern in their paving: fields between bands of dark setts. Waste baskets SHALL stand in the inner city of Unna beside benches, around the squares, along the lanes and at the car parks, each as a thing of its own on the map.

#### Scenario: Cross the market of Unna

- **WHEN** a player crosses the market of Unna in summer
- **THEN** they see bands of dark stones that divide the paving into fields, a little green in some joints, and a waste basket beside a bench

### Requirement: The donkey fountain on the market place of Unna invites to sit down

The fountain with the donkey SHALL stand in the open middle of the market place, on paving of its own with benches, flowers and lamps around it. Its water SHALL visibly move; in winter with snow it SHALL be frozen. At night the fountain SHALL be lit. Players SHALL be able to sit down on its rim, and nobody SHALL be able to walk through it.

#### Scenario: Sit down on the rim

- **WHEN** a player stands at the rim of the fountain and sits down
- **THEN** the character sits on the rim in front of the water, and others see it sitting there

#### Scenario: Get up again

- **WHEN** a player who sits on the rim gets up
- **THEN** the character stands beside the fountain and can walk on

#### Scenario: The seats are taken

- **WHEN** somebody already sits in a place on the rim
- **THEN** a player who sits down gets another free place in reach, or none

### Requirement: Houses and kerbs show their age

Houses, barns, garages and halls SHALL show small natural signs of age that differ from one to the next: moss and uneven tiles on roofs, dirt and streaks on walls, and on a few houses ivy or vines. Weeds SHALL grow in places along kerbs. The village SHALL NOT look run down.

#### Scenario: Neighbours differ

- **WHEN** the player looks at several houses of one street
- **THEN** some are nearly clean, some have moss and dirt, and each looks the same again the next time

#### Scenario: Ivy leaves the house usable

- **WHEN** ivy or a vine grows on a house
- **THEN** its windows and doors stay free

#### Scenario: Seasons

- **WHEN** it is autumn
- **THEN** vines are red and the weeds are yellowed
- **WHEN** it is winter and snow lies
- **THEN** no moss and no weeds are seen, and vines are bare

#### Scenario: A house was painted

- **WHEN** a house gets another colour in the game
- **THEN** its wall is clean, and its roof keeps its moss

### Requirement: A tunnel for pedestrians below the tracks at the shopping centre

North of the shopping centre of Unna the way below the tracks SHALL be a tunnel for pedestrians that is open at both ends. Whoever walks through it SHALL see themselves, the tiles and the lamps of the tunnel instead of the tracks above, and trains SHALL pass above.

#### Scenario: Walk below the tracks

- **WHEN** a player walks from the shopping centre north into the tunnel
- **THEN** the tracks above fade, the player is seen between tiled walls, and comes out on the northern side

### Requirement: Pictures from afar show railway bridges

A picture of the map that stands still, such as the map from above, SHALL show the decks of railway bridges and the lids of tunnels, so that no way seems to cross tracks where it passes below them.

#### Scenario: Look at the tunnel on the map from above

- **WHEN** the user looks at the tracks north of the shopping centre on the map from above
- **THEN** the tracks run across the way without a gap, and the mouth of the tunnel is seen south of them
