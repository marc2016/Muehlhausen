# animals Specification

## Purpose

Defines which animals live in and around the village, where they stay and how they react to the player.

## Requirements

### Requirement: Cows graze on the pastures
Herds of cows SHALL stand on meadows with a pasture fence, graze and walk about, and SHALL NOT leave the meadow.

#### Scenario: Watch a herd
- **WHEN** a player watches a herd for some minutes
- **THEN** the cows walk and graze, and none is outside the meadow

#### Scenario: Walk into a cow
- **WHEN** the player walks against a cow
- **THEN** the player goes around it instead of through it

### Requirement: Dogs and cats live in the village
Some houses SHALL have a dog or a cat that stays near the house and off the streets.

#### Scenario: Meet a dog
- **WHEN** the player comes close to a dog
- **THEN** the dog runs up to the player as far as it can get, and barks

#### Scenario: Meet a cat
- **WHEN** the player walks up very close to a cat that does not know them
- **THEN** the cat runs away

#### Scenario: Wait for a cat
- **WHEN** the player stands still near a cat for a moment
- **THEN** the cat comes closer and sits down beside the player

### Requirement: Tree frogs live at the water
Tree frogs SHALL sit and hop at the banks of streams and ponds.

#### Scenario: Come close to a frog
- **WHEN** the player comes close to a frog
- **THEN** it hops into the water and is gone

### Requirement: Animals respect obstacles
Animals SHALL NOT walk through buildings, fences or trees.

#### Scenario: Dog behind a fence
- **WHEN** a fence is between a dog and the player
- **THEN** the dog stays on its side

### Requirement: Animals on land keep out of the water
Animals that do not swim SHALL NOT stand in the water of a stream or pond.

#### Scenario: Walk along the bank
- **WHEN** a dog or a bird walks along the bank
- **THEN** its feet stay on land, unless it crosses on a bridge

### Requirement: Animals react to cars
Animals SHALL get out of the way of a car that comes towards them, and a car SHALL NOT drive through a cow.

#### Scenario: Drive over a pasture
- **WHEN** a car drives towards a cow
- **THEN** the cow moves aside, or the car stops in front of it

### Requirement: Animals can be petted
The player SHALL be able to pet a dog, a cat or a cow that is within reach, by touch and by keyboard, when not in a vehicle.

#### Scenario: Pet an animal
- **WHEN** the player stands beside a dog, a cat or a cow and chooses to pet it
- **THEN** the player turns to the animal, which stays, and a heart appears above it

#### Scenario: Pet a cat
- **WHEN** the player has petted a cat
- **THEN** the cat does not run away from the player for a while

#### Scenario: Nothing to pet
- **WHEN** no such animal is within reach
- **THEN** the game does not offer petting

### Requirement: Families of deer live beside the woods
Two families of deer, each with a stag with antlers, a doe and a fawn, SHALL live in the open beside woods, away from streets and houses, and each family SHALL stay together.

#### Scenario: Watch a family
- **WHEN** a player watches a family from afar
- **THEN** the deer graze and walk about, and the fawn stays near the doe

#### Scenario: Walk up to a family
- **WHEN** the player walks up to a family
- **THEN** the deer run away

#### Scenario: Wait for the fawn
- **WHEN** the player stands still near a family for a while
- **THEN** the fawn comes close and can be petted

#### Scenario: Pet a deer
- **WHEN** the player has petted one of the family
- **THEN** none of the family runs away from the player for a while

### Requirement: Horses stand on some pastures
Some pastures SHALL have horses instead of cows, and horses SHALL NOT leave the meadow by themselves.

#### Scenario: Meet a horse
- **WHEN** the player comes near a horse
- **THEN** the horse comes to the player as far as it can get

#### Scenario: Pet a horse
- **WHEN** the player stands beside a horse and chooses to pet it
- **THEN** the horse stays, and a heart appears above it

### Requirement: Mice live in the village
Mice SHALL live at barns and at some houses. There SHALL NOT be rats.

#### Scenario: Walk up to a mouse
- **WHEN** the player walks up to a mouse that does not know them
- **THEN** the mouse scurries away

#### Scenario: Wait for a mouse
- **WHEN** the player stands still near a mouse for a moment
- **THEN** the mouse comes closer and can be petted

### Requirement: Cows live in the barn
Cows SHALL eat, lie and stand in the cow barn of the dairy farm, and calves SHALL live in the hutches in its yard.

#### Scenario: Pet a cow in the barn
- **WHEN** the player stands at the rails beside a cow and chooses to pet it
- **THEN** the cow calls, and a heart appears at it

### Requirement: Player leads horses
The player SHALL be able to take a horse by its rein and lead it anywhere on foot, by key and by button. It SHALL walk behind the player the same way. A horse that is let go on a meadow SHALL graze there from then on. Elsewhere it SHALL go back to its own pasture once nobody sees it. No horse SHALL be in two places at once.

#### Scenario: Lead a horse
- **WHEN** the player stands beside a horse and presses E or the button "Pferd führen"
- **THEN** the horse follows them on a rein, also away from its pasture

#### Scenario: Let go on another meadow
- **WHEN** the player lets go of the horse on another meadow
- **THEN** it grazes there and is missing from its herd

#### Scenario: Let go on a street
- **WHEN** the player lets go of the horse where there is no meadow, or gets into a vehicle there
- **THEN** it waits, and is back on its own pasture once it is out of view

### Requirement: Deer come to feed
Deer SHALL come to a player on foot who holds feed in hand nearby and SHALL NOT flee from them. The player SHALL be able to feed each of them by touch and by keyboard, which uses up one portion, and to pet them.

#### Scenario: Lure a family
- **WHEN** the player takes the feed in hand within 45 metres of a family and nothing is in the way
- **THEN** the stag, the doe and the fawn come and stand beside the player

#### Scenario: Feed a deer
- **WHEN** a hungry deer is within reach and the player chooses to feed it
- **THEN** it eats, a heart appears above it, there is one portion less, and it is not hungry for a minute

#### Scenario: Put the feed away
- **WHEN** the player no longer holds the feed
- **THEN** the deer are shy again after a while and go back to their meadow

#### Scenario: No deer around
- **WHEN** the player wants to lure deer where there are none
- **THEN** the game says where on the map to find them
