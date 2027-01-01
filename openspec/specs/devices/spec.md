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
- **THEN** the sparkler is gone and L2 honks

### Requirement: One button puts things away
On foot and outside, the key G, a button on the screen and L1 on the controller SHALL put away whatever is in hand. What was in use SHALL end, and a torch that is put away SHALL go out. With empty hands there SHALL be no such button. When three things can be done at a place, L1 SHALL do the third of them instead.

#### Scenario: Free hands at once
- **WHEN** the player holds the football and presses G or L1
- **THEN** the hands are empty, the bag stays closed, and the football is in the bag

#### Scenario: Put the torch away
- **WHEN** the player puts away the torch while it shines
- **THEN** the light goes out

### Requirement: Torch

The torch SHALL light the way in the dark when it is on, also while another device is in hand. With the torch in hand its beam SHALL begin at the lens, whichever way the figure looks and however tall it is.

#### Scenario: Fish at night

- **WHEN** the player switches the torch on and takes the fishing rod in hand
- **THEN** the light stays on

#### Scenario: Look around with the torch

- **WHEN** the player turns to any of the four sides with the shining torch in hand
- **THEN** the beam comes out of the torch and points to that side

### Requirement: Binoculars
With the binoculars the player SHALL look around further away with the keys for walking or the joystick, while the figure stands still.

#### Scenario: Look for deer
- **WHEN** the player uses the binoculars and pushes the joystick to the right
- **THEN** the view moves to the right through a round frame, and returns to the figure when the binoculars are put down

### Requirement: Camera and album
The camera SHALL take a picture of what is in front of the figure, and the phone SHALL show the newest 20 pictures with place and date. The player SHALL be able to look at them in large, download and delete them.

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

At a stream or pond the player SHALL be able to cast the line. A fish near the float SHALL swim to it, and the player SHALL catch that fish by pulling when it bites. Where fish are near, they SHALL bite sooner. The bag SHALL count each kind.

#### Scenario: A fish bites

- **WHEN** the float goes under and the player presses the button in time
- **THEN** the game names the fish and the bag counts it

#### Scenario: Cast next to a carp

- **WHEN** the float lands next to a carp and the player pulls when it bites
- **THEN** the carp is caught and no longer in the pond

#### Scenario: Too late

- **WHEN** the player does not pull in time
- **THEN** the fish swims away and the line stays out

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

### Requirement: Axe

The bag SHALL offer an axe. Next to a tree, four strikes SHALL fell it, and its logs SHALL go into the bag as firewood.

#### Scenario: Fell a tree

- **WHEN** the player strikes a tree four times
- **THEN** it tips over, a stump stays, and there is more firewood in the bag

#### Scenario: No tree

- **WHEN** the player strikes where no tree is
- **THEN** the game says to stand next to a tree

### Requirement: Shovel

The bag SHALL offer a shovel that digs a hole in soft ground. If no treasure lies there, the player SHALL sometimes find a worm.

#### Scenario: Hard ground

- **WHEN** the player digs on a street in summer
- **THEN** the game says that the ground is too hard

### Requirement: Plant

At a hole the player SHALL be able to plant a flower that fits the season, or a tree. It SHALL grow within a day.

#### Scenario: Plant a tree

- **WHEN** the player chooses an apple tree at a hole
- **THEN** the hole is closed, a sprout stands there, and a day later a tree

### Requirement: Clear snow

In winter the shovel SHALL clear snow from paths and streets. Whoever clears the ground in front of a home SHALL be thanked with cocoa.

#### Scenario: In front of a door

- **WHEN** the player has cleared four places in front of a home
- **THEN** the neighbour says thank you, and there is cocoa in the pantry

### Requirement: Bait

If the player has worms, casting the line SHALL use one up, and a fish SHALL then bite in less than half the time.

#### Scenario: Fish with a worm

- **WHEN** the player casts the line with worms in the bag
- **THEN** the game says so, and there is one worm less

### Requirement: Rocket

The bag SHALL offer rockets and say how many there are. Using one SHALL light its fuse, and then it SHALL rise from the hand, burst above the player and light up the night. Every player SHALL have 10 rockets to begin with, and the number SHALL be kept with the saved game. Other players nearby SHALL see the rocket too.

#### Scenario: Fire a rocket

- **WHEN** the player has the rocket in hand and presses the button for the device
- **THEN** the fuse burns down, the rocket rises and bursts, and there is one less in the bag

#### Scenario: No rockets left

- **WHEN** the player has fired the last rocket and presses the button again
- **THEN** the game says that there are none left

#### Scenario: Get into a car

- **WHEN** the player gets into a car while the fuse burns
- **THEN** the rocket does not rise and stays in the bag

### Requirement: Skateboard and inline skates
The bag SHALL always hold a skateboard and inline skates. With one of them in hand, the button of the device SHALL let the player get on anywhere outside where there is room. After getting off, it SHALL be back in the bag and nothing SHALL stay on the map.

#### Scenario: Ride off
- **WHEN** a player with the skateboard in hand presses the button of the device
- **THEN** the character stands on it and rides like on any other skateboard

#### Scenario: Get off
- **WHEN** the player gets off or presses the key of the device again
- **THEN** the character brakes, stands on foot at that place and carries the skateboard under the arm

#### Scenario: Two players
- **WHEN** two players ride on their own inline skates
- **THEN** each sees the other on them, and nobody can take them away

### Requirement: Umbrella

The bag SHALL offer an umbrella that the player opens and closes in any weather. It SHALL stay open while the player walks, and other players SHALL see it.

#### Scenario: Walk in the rain

- **WHEN** the player opens the umbrella and walks on
- **THEN** the figure walks under the open umbrella, and other players see it too

#### Scenario: Get into a car

- **WHEN** a player with an open umbrella gets into a car
- **THEN** the umbrella is closed when they get out again

### Requirement: Chainsaw

The bag SHALL offer a chainsaw. While its button is held, a tree within reach SHALL fall after one second, and its logs SHALL go into the bag as firewood. A click on a button that cannot be held SHALL saw until the tree is through.

#### Scenario: One tree after the other

- **WHEN** the player holds the button and walks from one tree to the next
- **THEN** each of them falls after one second within reach

#### Scenario: Let go too early

- **WHEN** the player lets go before the tree is through
- **THEN** the tree stays, and the game says to hold the button

#### Scenario: No tree

- **WHEN** the player starts the saw where nothing can be sawn
- **THEN** the game says to stand next to a tree

### Requirement: Saw up a trunk

After felling with the chainsaw the trunk SHALL lie beside the stump. Sawing it up SHALL give as much firewood as the felling did and leave sawdust.

#### Scenario: Twice the wood

- **WHEN** the player fells a tree with the saw and saws up its trunk
- **THEN** there are twelve more pieces of firewood in the bag, if there is room

### Requirement: Helmet for sawing

While the chainsaw runs, the figure SHALL wear a helmet with ear muffs and a visor, for all players to see.

#### Scenario: Stop sawing

- **WHEN** the player lets go of the button
- **THEN** the figure wears what it wore before

### Requirement: Toy duck and paper boat

The bag SHALL hold a toy duck and a paper boat that never run out. Taking one SHALL let the player choose which one it is, and others SHALL see the chosen one in the player's hand. At the bank of a stream the button SHALL put it on the water.

#### Scenario: Choose a duck

- **WHEN** a player takes the duck from the bag and chooses the one with the crown
- **THEN** the figure holds that duck, and the button puts it into the stream in front of the figure

### Requirement: Football

The bag SHALL hold a football. The button SHALL put it down in front of the player, whose hands are then empty. Beside their own ball the game SHALL offer to pick it up, which puts it in hand again. Each player SHALL have one ball out at most.

#### Scenario: Put down and pick up

- **WHEN** a player puts the football down, walks up to it and picks it up
- **THEN** it lies in the village no more, and the figure holds it

### Requirement: Snow shovel

The bag SHALL offer a red snow shovel. While its button is held in winter, the player SHALL walk more slowly and clear a lane on pavements and streets. Whoever clears the ground in front of a home SHALL be thanked with cocoa, as with the ordinary shovel.

#### Scenario: Push a lane

- **WHEN** the player holds the button and walks along a pavement in winter
- **THEN** a lane without snow lies behind them, with heaps beside it

#### Scenario: No snow

- **WHEN** the player uses the snow shovel in summer
- **THEN** the game says that there is no snow

### Requirement: Bucket of grit

The bag SHALL offer a bucket of grit, which never runs out. While its button is held in winter, the player SHALL strew grit on pavements and streets. Whoever grits three places in front of a home SHALL get three Taler from the neighbour.

#### Scenario: Grit in front of a door

- **WHEN** the player has gritted three places in front of a home
- **THEN** the neighbour comes out and says thank you, and the player has three more Taler

### Requirement: Snowman

With the snow shovel in hand and three heaps of snow nearby, the player SHALL be able to build a snowman, which uses them up. It SHALL be of one of three sizes by chance, from as small as a child to a little larger than an adult.

#### Scenario: Build one

- **WHEN** the player chooses "Schneemann" next to three heaps
- **THEN** the heaps are gone and a snowman stands there

### Requirement: Sky lantern

The bag SHALL hold a sky lantern that never runs out. The button SHALL first light it and then let it go. Others SHALL see it in the player's hand, with its colour and whether it is lit. The next lantern SHALL have another colour.

#### Scenario: Light and let go

- **WHEN** a player with the lantern in hand presses the button twice
- **THEN** the lantern first glows in the hand and then rises

#### Scenario: Put away

- **WHEN** a player takes another device while the lantern is lit
- **THEN** it goes out and does not rise

### Requirement: Snowball

The bag SHALL hold a snowball to be formed. Its button SHALL form one and then throw it. With empty hands, or with the torch switched off while it is light, the button SHALL form a snowball where snow lies, without the bag.

#### Scenario: Empty hands

- **WHEN** a player with empty hands stands in the snow and presses T or L2 twice, with a short break
- **THEN** a snowball is formed and then thrown

#### Scenario: Summer

- **WHEN** a player with empty hands stands on a meadow in summer
- **THEN** no button for a snowball is shown
