# passers-by Specification

## Purpose

Defines where people who are not players walk through the village and how they behave towards the player.

## Requirements

### Requirement: Passers-by walk through the village
While the player is among the houses, invented people SHALL walk along the streets nearby, on the pavement where there is one and otherwise at the side of the street. They SHALL use the roadway only to cross it or to get past something that blocks the pavement, and SHALL NOT stop on it to greet.

#### Scenario: Stand at a village street
- **WHEN** the player stands at a street among houses for a while
- **THEN** people come past, and they walk at the side of the street

#### Scenario: Leave the village
- **WHEN** the player is in the fields, far from any house
- **THEN** no new passers-by appear there

#### Scenario: Walk along a street with a pavement
- **WHEN** a passer-by goes along a street with a pavement and passes a lamp
- **THEN** they walk around the lamp and stay off the middle of the roadway

#### Scenario: Cross a street
- **WHEN** a passer-by has to get to the other side
- **THEN** they cross without walking along the roadway, on a zebra crossing if one is near

### Requirement: Passers-by greet
A passer-by SHALL stop, turn to the player and greet when the player comes close, and SHALL then walk on. The greeting SHALL fit the time of day, the season, the weather, a special day or what the passer-by is doing, by the clock of the village. It SHALL NOT contradict the time of day, the light or the weather. The postman, the parcel driver and those who clear the pavement SHALL greet in the same way.

#### Scenario: Meet someone
- **WHEN** the player comes close to a passer-by
- **THEN** a short German greeting appears above the passer-by, who walks on after a few seconds even if the player stays

#### Scenario: Meet someone in the evening
- **WHEN** the player meets passers-by in the evening
- **THEN** some of them say good evening, and none says good morning

#### Scenario: Meet people in another season
- **WHEN** the player meets passers-by in winter and, after an admin has changed the season, in summer
- **THEN** some talk about the cold in winter and about the sunny day in summer, and never the other way round

#### Scenario: Meet people on a special day
- **WHEN** the player meets passers-by at Christmas, New Year or Easter
- **THEN** some of them wish a merry Christmas, a happy New Year or a happy Easter

### Requirement: Passers-by do not appear out of nowhere
After the map has opened, passers-by SHALL appear and disappear only outside the view or through the door of a house or the shop.

#### Scenario: Watch a street
- **WHEN** the player watches a street
- **THEN** people enter and leave the picture only at its edge or through a door

### Requirement: Passers-by react to cars
Passers-by SHALL get out of the way of a car that comes towards them, and a car SHALL NOT drive through them.

#### Scenario: Drive towards someone
- **WHEN** a car drives towards a passer-by
- **THEN** the passer-by leaps to the side, says something about it and walks on after the car has passed

#### Scenario: Someone cannot get away
- **WHEN** a passer-by has no room to get out of the way
- **THEN** the car stops in front of them and can drive back

### Requirement: Passers-by dress for the season and the weather
Passers-by SHALL wear clothes that fit the season. When it rains, some SHALL open umbrellas of different kinds, one after the other, and some who set out in the rain SHALL wear raincoats. In a thunderstorm they SHALL hurry, and fewer SHALL be outside.

#### Scenario: Summer and winter
- **WHEN** a player meets passers-by in July and again in January
- **THEN** they wear T-shirts and light clothes in July, and warm jackets, caps and gloves in January

#### Scenario: It begins to rain
- **WHEN** rain begins while passers-by are in view
- **THEN** several of them open an umbrella, and they close it again after the rain

#### Scenario: Thunderstorm
- **WHEN** a thunderstorm comes up
- **THEN** the people walk faster, and the wind turns some umbrellas inside out

### Requirement: Passers-by do not slow down the game
However many passers-by there are, they SHALL look for their ways one after the other, and the search SHALL be spread over as many frames as it needs, so that it takes only a small, fixed share of each.

#### Scenario: Several need a new way
- **WHEN** several passers-by need a new way at the same time
- **THEN** they look for it one after the other, in different frames

#### Scenario: A way is hard to find
- **WHEN** the search for a way has to look at thousands of places
- **THEN** it goes on in the next frames and finds the same way as if it had been done at once
- **AND** the passer-by waits for it

#### Scenario: Something else comes up
- **WHEN** a passer-by is sent elsewhere while a way is looked for
- **THEN** they follow the new way, and the other one is dropped

### Requirement: Children are out by day

While it is light, some of the passers-by SHALL be children, who are smaller, a little quicker and greet in their own words. They SHALL dress for the season and the weather. They SHALL NOT drive, ride buses alone or be called to help.

#### Scenario: Meet a child

- **WHEN** the player walks along the streets by day for a while
- **THEN** children come past, and one who is close greets

#### Scenario: Evening

- **WHEN** it gets dark
- **THEN** no new children come, and those out of view have gone home

### Requirement: Passers-by have a daily routine
Passers-by SHALL be outside for a reason that fits the time of day: going to work or coming home from it, walking a dog, taking a walk, shopping in the village shop, or visiting somebody. The reason SHALL come from the plan of that villager for the day. How many are outside at most SHALL depend on the hour and on whether it is a weekday, a Saturday, or a Sunday or holiday.

#### Scenario: On a weekday morning
- **WHEN** the player walks through the village at seven on a weekday
- **THEN** many people are on their way to work or walk their dogs

#### Scenario: Somebody goes shopping
- **WHEN** a passer-by goes shopping
- **THEN** they walk to the village shop, go in, come out with a bag after a while and carry it home

#### Scenario: Somebody walks the dog
- **WHEN** a passer-by walks a dog
- **THEN** the dog walks beside them on a leash, and the player can pet it while its owner waits

#### Scenario: On a Sunday
- **WHEN** it is a Sunday or a holiday
- **THEN** nobody goes to work, and nobody goes shopping in the afternoon

### Requirement: Nobody is outside late at night
From 23:00 until 5:00 no passers-by SHALL set out, and those who are still outside SHALL go home. While New Year is celebrated, people SHALL stay up.

#### Scenario: Three in the morning
- **WHEN** the player walks through the village at three
- **THEN** they meet no passers-by

#### Scenario: It gets late
- **WHEN** it turns eleven while passers-by are in view
- **THEN** they walk home and go in at their doors

#### Scenario: New Year's Eve
- **WHEN** it is half past midnight on New Year's Day
- **THEN** people are still outside

### Requirement: Villagers have a house
Everybody who leaves a house SHALL live there and SHALL come back to the same house. Nobody SHALL be outside and at home at the same time.

#### Scenario: Somebody is out
- **WHEN** the player meets somebody in the street and then enters that person's house
- **THEN** that person is not inside

#### Scenario: Somebody comes home
- **WHEN** a passer-by goes in at their door and the player follows
- **THEN** that person is inside

#### Scenario: Walk with the dog
- **WHEN** somebody walks a dog
- **THEN** it is the dog of their household, and it is not at home meanwhile

### Requirement: Every villager has a plan of their own
Every villager SHALL have a plan for the day that says when they are out of the house and what for, and it SHALL be the same in every game. Adults SHALL have a way of life that does not change: commuting to work, an early or a late shift, work in the village with lunch at home, work at a desk at home, keeping the house, or being retired. Children SHALL go to school on school days. The hours of work and school SHALL be the same on every working day. Around them the plan SHALL hold the rounds with the dog of the household, shopping, walks, visits and playing. Nobody SHALL be in two places at once, and no plan SHALL have anybody out between 23:00 and 4:30.

#### Scenario: Meet the same neighbour again
- **WHEN** the player stands at the same door at the same time on two working days
- **THEN** the same person leaves for work on both days

#### Scenario: Shift workers
- **WHEN** it is half past five on a working day
- **THEN** those on the early shift are on their way, and those on the late shift come home after ten at night

#### Scenario: Lunch at home
- **WHEN** somebody works in the village
- **THEN** they come home around noon and leave again after lunch

#### Scenario: The dog's rounds
- **WHEN** a household has a dog
- **THEN** it is walked several times a day by somebody who lives there, at about the same times on every working day

#### Scenario: Say what they are doing
- **WHEN** the player meets somebody on the way to the early shift or on the last round with the dog
- **THEN** their greeting may say so

#### Scenario: At home by plan
- **WHEN** the player enters a home while its plan has somebody at work
- **THEN** that person is not inside

### Requirement: Plans hold journeys by train
The plans of some commuters SHALL take them to work and back by train, and some villagers SHALL go to the town for a few hours now and then, but not on Sundays and holidays. They SHALL walk to the nearest station if one is near their home, and SHALL NOT be at home until they are back.

#### Scenario: Go to work by train
- **WHEN** the player follows a commuter who takes the train from their door in the morning
- **THEN** they walk to the platform, get into the next train, and are not at home for the day

#### Scenario: Come home
- **WHEN** the player stands at a station late in the afternoon
- **THEN** villagers get out of the trains and walk home

### Requirement: Pictures of people do not pile up

The game SHALL keep only the pictures of people and animals that were seen last, up to a fixed number, so that a long visit takes no more memory than a short one.

#### Scenario: Play for hours

- **WHEN** hundreds of different people in all kinds of clothes have come past
- **THEN** only the last 600 pictures are kept, and everybody in view is drawn as before
