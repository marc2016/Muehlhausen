# day-and-night Specification

## Purpose

Defines the time in the village, the light by day and by night, and how admins set both.

## Requirements

### Requirement: Day and night follow the clock

The village SHALL be bright by day and dark by night, with dawn and dusk between, by the height of the sun in Unna-Mühlhausen at the date and time in the village.

#### Scenario: Afternoon in December

- **WHEN** it is 18:00 on a day in December in the village
- **THEN** it is dark

#### Scenario: Evening in June

- **WHEN** it is 20:00 on a day in June in the village
- **THEN** it is bright

#### Scenario: Night falls during the game

- **WHEN** the sun sets while someone plays
- **THEN** the light changes step by step, without a reload

### Requirement: Light in the dark

In the dark, street lamps and lit windows SHALL shine, vehicles that somebody drives SHALL have headlights that always point where the vehicle is seen to point, and the torches that players have switched on SHALL shine, those of the other players included. Without a torch the player SHALL still see the own figure.

#### Scenario: Walk across a field at night

- **WHEN** a player walks at night where there is no lamp and switches the torch on
- **THEN** the player sees the ground in front of the figure

#### Scenario: Drive at night

- **WHEN** a player drives a car at night
- **THEN** its headlights light the road ahead and turn with the car

#### Scenario: Turn on a slow device

- **WHEN** a car turns at night and its picture in the new direction is not drawn yet
- **THEN** its headlights wait and turn together with the car

#### Scenario: Noon

- **WHEN** it is noon
- **THEN** no lamp, torch or headlight shines

### Requirement: The time is shown

The game SHALL show the season and the time in the village beside the name of the place. On small screens the time SHALL stand there and the season in the options of the phone.

#### Scenario: Look at the clock

- **WHEN** it is 17:45 in the village in winter
- **THEN** the sign says "Winter" and "17:45"

### Requirement: A day lasts as long as a real one unless set otherwise

Unless an admin has set something, the time in the village SHALL be the real time in Germany.

#### Scenario: New server

- **WHEN** a player opens the game on a new server at 09:30 in Germany
- **THEN** it is 09:30 in the village

#### Scenario: Wrong clock in the browser

- **WHEN** the clock of a player's device is an hour wrong
- **THEN** the player still sees the same time as the others

### Requirement: Admins set the time

The game SHALL offer admins a menu to set the season, whether snow lies in winter, the day, the time and how long a day lasts, and to go back to the real time. A change SHALL reach everybody in the village at once and SHALL survive a restart of the server.

#### Scenario: Make it night

- **WHEN** an admin sets the time to 23:00
- **THEN** it gets dark for all players, and the time goes on from there

#### Scenario: Short days

- **WHEN** an admin lets a day last one hour
- **THEN** the time goes on from where it was, 24 times as fast

#### Scenario: Only the season

- **WHEN** an admin sets the season to summer and nothing else
- **THEN** the village looks like summer and still has the real time

#### Scenario: Let snow lie

- **WHEN** an admin chooses "liegt" for the snow on a winter day without snow
- **THEN** the village is white for all players, until an admin chooses otherwise

#### Scenario: Back to the real time

- **WHEN** an admin presses "Echte Zeit"
- **THEN** season, day and time are those of Germany again, and snow comes and goes by itself

### Requirement: Only admins set the time

The game SHALL show the admin menu only to admins, and the server SHALL refuse changes of the time by anybody else and values that make no sense.

#### Scenario: Ordinary player

- **WHEN** a player or moderator is in the village
- **THEN** there is no button for the menu, and a request to set the time is answered with 403

#### Scenario: Impossible value

- **WHEN** an admin's request lets a day last no time at all
- **THEN** the server answers 400 and the time stays as it was

### Requirement: The menu works without a server

In the published preview the menu SHALL change the time for the open page only.

#### Scenario: Owner tries the night

- **WHEN** the owner sets the time to 23:00 in the preview
- **THEN** it gets dark there, and after a reload it is the real time again

### Requirement: Lights in the windows follow the time
In the evening the windows of a home SHALL go dark one after another until everybody there is in bed, in each home at its own time. At night only a few windows in the village SHALL be lit, and in the morning the lights SHALL come on again, later on free days. At the turn of the year people SHALL stay up. Other buildings SHALL be lit while somebody is there. The glow in front of a window SHALL go with its light. All players SHALL see the same lights.

#### Scenario: Late in the evening
- **WHEN** a player walks through the village between 21:00 and midnight
- **THEN** one window after another goes dark

#### Scenario: In the middle of the night
- **WHEN** it is 3:00
- **THEN** nearly all homes are dark, and a light is on only here and there

#### Scenario: Early on a weekday in winter
- **WHEN** it is 6:15 on a weekday in January
- **THEN** some homes are lit again and others are still dark

#### Scenario: After closing time
- **WHEN** it is 23:00
- **THEN** the windows of the village shop, the kindergarten and the parish hall are dark

#### Scenario: The last guests have left
- **WHEN** it is 4:00 and nobody sits in the pub
- **THEN** a single light is on there

### Requirement: Shadows follow the sun

Outdoors the shadows of buildings, trees, hedges, walls, fences, things, vehicles, people and animals SHALL fall away from the sun as it stands over Unna-Mühlhausen at the date and time in the village, and SHALL be longer the lower it stands. They SHALL fade when the sun sets and under clouds. Shadows that meet on the ground SHALL NOT get darker there. What lies level with the ground SHALL NOT throw one. Each shadow SHALL have the outline of what throws it. Without sun only a faint short shade SHALL stay at the foot of things.

#### Scenario: From morning to evening

- **WHEN** a player stands beside a house on a sunny day from eight in the morning until seven in the evening
- **THEN** its shadow lies in the west at first, turns over the north and lies in the east in the end

#### Scenario: Summer and winter

- **WHEN** it is noon on a sunny day in December
- **THEN** shadows are longer than at noon in June

#### Scenario: Rain

- **WHEN** rain clouds cover the sky
- **THEN** the shadows fade to a faint short shade and come back with the sun

#### Scenario: The shape of a shadow

- **WHEN** a player looks at the shadow of a tree, a lamp, a bench, a person or an animal in the sun
- **THEN** it has the outline of that thing and starts at its foot, also when a person holds something in the hand

#### Scenario: The start of the game

- **WHEN** the village opens
- **THEN** it is shown without waiting for the shadows, which follow right after it
