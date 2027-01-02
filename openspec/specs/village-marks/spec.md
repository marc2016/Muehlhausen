# village-marks Specification

## Purpose

Defines what players change in the village, such as felled trees and plants, and how all others see it.

## Requirements

### Requirement: Everybody sees the same changes

Felled trees, holes, planted flowers and trees, and places cleared of snow SHALL look the same to all players, and SHALL still be there after the server was restarted.

#### Scenario: Another player fells a tree

- **WHEN** a player fells a tree while another one watches
- **THEN** the other sees it tip over, and then the stump

#### Scenario: Come later

- **WHEN** a player joins after a tree was felled
- **THEN** they see the stump or what has grown from it since

#### Scenario: Without a server

- **WHEN** the game runs without a server
- **THEN** everything works for the player alone and is kept in the browser

### Requirement: Trees grow again

A felled tree SHALL grow again at the same place: first a stump, after an hour a sprout, after eight hours a young tree, and after a day the full tree.

#### Scenario: The next day

- **WHEN** a day has passed since a tree was felled
- **THEN** the same tree stands there again and can be felled

### Requirement: Limits

The server SHALL only accept changes close to the player who makes them, and SHALL limit how many each account can have at a time. When there are more, the oldest SHALL give way.

#### Scenario: Too many

- **WHEN** a player fells one more tree than the limit
- **THEN** the tree that they felled first stands again

#### Scenario: Far away

- **WHEN** a client sends a change far from its player
- **THEN** the server ignores it

### Requirement: Shovelled snow lies in heaps

Beside a place that was cleared with the shovel SHALL lie heaps of snow that stand out from the ground, on snow as well as on asphalt.

#### Scenario: Clear a place

- **WHEN** a player clears snow with the shovel
- **THEN** bare ground shows there, with shaded heaps of snow beside it

### Requirement: Everybody sees the trunks

A trunk that lies after sawing, and the sawdust after sawing it up, SHALL look the same to all players and SHALL be gone after ten minutes.

#### Scenario: Another player saws up a trunk

- **WHEN** a player saws up a trunk while another one watches
- **THEN** the other sees sawdust instead of the trunk

### Requirement: Toys as marks

Toys on the water SHALL be kept like other changes for 15 minutes, with at most eight for each account. Several SHALL be able to start in the same place.

#### Scenario: Two toys from one place

- **WHEN** a player puts in a second toy at the same spot
- **THEN** both float, and with the ninth the first one is gone

### Requirement: Lanes, grit and snowmen as marks

Cleared lanes and grit SHALL be kept for two hours and snowmen for a day, and SHALL look the same to all players. Each account SHALL have at most 120 cleared places, 80 gritted places and three snowmen.

#### Scenario: A friend clears the pavement

- **WHEN** a player clears a lane while another one watches
- **THEN** the other sees the same lane

#### Scenario: A fourth snowman

- **WHEN** a player builds a fourth snowman
- **THEN** their first one is gone

### Requirement: Lanterns as marks

Lanterns in the sky SHALL be kept like other changes for four minutes, with at most 20 for each account. Several SHALL be able to start in the same place.

#### Scenario: Two lanterns from one place

- **WHEN** a player lets a second lantern go at the same spot
- **THEN** both fly, and with the 21st the first one is gone

### Requirement: Heaps from wheelbarrows as marks
What a player tips out of a wheelbarrow SHALL be a mark that says what lies there and how much of it. All players SHALL see it for 24 hours or until somebody picks it up. There SHALL be at most 20 of each player; a further one takes the oldest away.

#### Scenario: Somebody picks a heap up
- **WHEN** a player picks up a heap that another one has tipped out
- **THEN** it disappears for all players

### Requirement: Raked gardens as marks
Where a player has loaded the leaves of a garden SHALL be a mark for 24 hours, so that no player sees leaves there.

#### Scenario: Leaves are gone for everybody
- **WHEN** a player loads a heap of leaves in a garden
- **THEN** the heap is gone for all players until the next day

### Requirement: Moved goods as marks
Goods that a forklift or a telescopic loader has set down, and first places that it has emptied, SHALL be marks that all players see for 24 hours. A mark of goods SHALL say what it is, how it is turned and at which level it stands, and several levels MAY share one place. There SHALL be at most 40 goods and 60 emptied places of each player; a further one takes the oldest away.

#### Scenario: Somebody takes the topmost pallet
- **WHEN** a player lifts the upper one of two pallets that another player has stacked
- **THEN** it disappears for all players and the lower one stays

### Requirement: Cleared places stay clear

What a player clears on foot SHALL stay clear while they go on clearing for at least two minutes without a break. Pieces that reach the server close together SHALL all count.

#### Scenario: Clear a large place

- **WHEN** a player pushes the snow shovel over a car park for two minutes
- **THEN** the lanes that they cleared first are still clear

#### Scenario: A slow connection

- **WHEN** three pieces of a lane are held up and reach the server at the same moment
- **THEN** all three are clear for everybody

### Requirement: Everybody sees what was tidied

A mended pothole, a place without litter or weeds, a clean wall and an emptied bin SHALL look the same to all players. A bin SHALL be able to get full again.

#### Scenario: Another player was faster

- **WHEN** somebody has tidied a place
- **THEN** nobody else can tidy it again or be paid for it
