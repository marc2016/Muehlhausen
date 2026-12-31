# Design

## Context

Benches already let players sit at fixed seats, devices from the bag use the key T and the button L2, and the server only passes on what a player says about themselves.

## Goals / Non-Goals

**Goals:** a camp that several players share, which works with thumbs on small phones.

**Non-Goals:** buying food (#132), hunger, weather that puts out the fire.

## Decisions

### The camp is one set with a fixed layout

Pitching puts up tent, fireplace, logs and table at fixed places around one point. So the saved game and the messages hold only that point, the tent and its colour, and one check for room covers everything. If there is no room at the player's feet, places close by are tried.

### Camps add seats and obstacles to the map

`GameMap` gets a list of obstacles and seats that come and go. Sitting, getting up, vehicles and animals then work around a camp without knowing about it.

### Roasting on one held button

Holding A, E, the space bar or the button in the panel browns the food; letting go before it is brown only takes it off the fire. This is a game of timing that needs one thumb. Ingredients are used up only when the dish is done, so cancelling costs nothing.

### Others get the camp with the position

The camp and the pose are optional fields of the position. The server checks their range and passes them on. There is nothing to store there, and a camp disappears with its player.

## Risks / Trade-offs

- [A camp may appear where another player stands] → Whoever is stuck is already moved to the next free place.
- [An older game meets a newer server or the other way round] → All fields are optional.
