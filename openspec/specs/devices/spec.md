# devices Specification

## Purpose

Defines the devices in the bag, such as the torch, and what they do.

## Requirements

### Requirement: Devices in the bag
The bag SHALL offer a torch, binoculars, a camera, a metal detector, a fishing rod, a net, a kite and a sparkler. The player SHALL be able to take one of them in hand or none, and the choice SHALL be kept with the saved game.

#### Scenario: Take a device in hand
- **WHEN** the player chooses the kite in the bag
- **THEN** the bag closes, the figure holds the kite, and the button for the device says what it does

#### Scenario: Put it away
- **WHEN** the player chooses the device in hand again
- **THEN** the hand is empty and there is no button for a device

### Requirement: One button uses the device
On foot and outside, the key T, a button on the screen and L2 on the controller SHALL use the device in hand. In a vehicle, in a house or on a bench it SHALL not be usable.

#### Scenario: Get into a car
- **WHEN** a player with a burning sparkler gets into a car
- **THEN** the sparkler is gone and L2 brakes

### Requirement: Torch
The torch SHALL light the way in the dark when it is on, also while another device is in hand.

#### Scenario: Fish at night
- **WHEN** the player switches the torch on and takes the fishing rod in hand
- **THEN** the light stays on

### Requirement: Binoculars
With the binoculars the player SHALL look around further away with the keys for walking or the joystick, while the figure stands still.

#### Scenario: Look for deer
- **WHEN** the player uses the binoculars and pushes the joystick to the right
- **THEN** the view moves to the right through a round frame, and returns to the figure when the binoculars are put down

### Requirement: Camera and album
The camera SHALL take a picture of what is in front of the figure, and the bag SHALL show the newest 20 pictures with place and date. The player SHALL be able to look at them in large, download and delete them.

#### Scenario: Photograph a horse
- **WHEN** a horse is in the frame and the player takes a picture
- **THEN** the album shows the picture, and its caption names the horse and the street

### Requirement: Metal detector
While it is on, the detector SHALL beep faster the closer the nearest thing is that the player has not found yet.

#### Scenario: Come closer
- **WHEN** the player walks towards a thing not found yet
- **THEN** the beeps follow each other faster

#### Scenario: Nothing near
- **WHEN** nothing lies within 60 metres
- **THEN** the detector is silent and the game says so

### Requirement: Fishing
At a stream the player SHALL be able to cast the line, and SHALL catch a fish by pulling when it bites. The bag SHALL count each kind.

#### Scenario: A fish bites
- **WHEN** the float goes under and the player presses the button in time
- **THEN** the game names the fish and the bag counts it

#### Scenario: Too late
- **WHEN** the player does not pull in time
- **THEN** the fish is gone and the line stays out

#### Scenario: No water
- **WHEN** the player casts far from water
- **THEN** the game says that this needs water

### Requirement: Net
A swing of the net SHALL catch a butterfly or dragonfly within reach. The bag SHALL count each kind.

#### Scenario: Catch a butterfly
- **WHEN** a brimstone butterfly is within reach of a swing
- **THEN** it disappears from the meadow and the bag counts it

#### Scenario: Winter
- **WHEN** the player swings the net in winter
- **THEN** the game says that nothing flies in winter

### Requirement: Kite and sparkler
The kite SHALL fly above the village on a line from the hand. The sparkler SHALL spray sparks for half a minute and shine in the dark.

#### Scenario: Sparkler burns down
- **WHEN** half a minute has passed since it was lit
- **THEN** it goes out and can be lit again

### Requirement: Whistle
The bag SHALL also offer a whistle. When it is blown, all cars and vehicles of the post nearby SHALL stop for some seconds, also when another player blows it.

#### Scenario: Stopping a car
- **WHEN** the player blows the whistle and a car drives by nearby
- **THEN** it stops and goes on after a while
