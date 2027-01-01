# wheelbarrows Specification

## Purpose

Defines how wheelbarrows are pushed through the village, what they carry and what that is good for.

## Requirements

### Requirement: Wheelbarrows are pushed on foot
Wheelbarrows of sheet metal, plastic and wood SHALL stand in the village. A player SHALL be able to take one by the grips, push it at about walking speed, also over meadows, and leave it anywhere. A loaded one SHALL be slower.

#### Scenario: Push one
- **WHEN** a player stands beside a wheelbarrow and chooses "Schieben"
- **THEN** the figure walks behind it in every direction, and other players see both

### Requirement: Wheelbarrows carry things from the bag
A player SHALL be able to put up to 12 things from the bag into a wheelbarrow and take them out again. Everybody SHALL see what lies in it. The things SHALL stay in the saved game.

#### Scenario: Load firewood
- **WHEN** a player puts firewood into a wheelbarrow
- **THEN** it is gone from the bag and logs are seen in the wheelbarrow

### Requirement: A load can be tipped out
A player SHALL be able to tip out everything at once, except on streets, tracks and water. It SHALL lie there as heaps that all players see and that anybody can pick up within a day.

#### Scenario: Tip out and pick up
- **WHEN** a player tips out firewood and another one picks the heap up
- **THEN** the other player has the firewood and the heap is gone for everybody

### Requirement: Leaves are taken away in autumn
In autumn heaps of leaves SHALL lie in gardens. A player SHALL be able to load them, and SHALL get 3 Taler for each heap that is tipped out away from the houses.

#### Scenario: Help the neighbours
- **WHEN** a player loads a heap of leaves and tips it out on a meadow far from any door
- **THEN** the player gets 3 Taler, and the heap in the garden is gone for a day

### Requirement: Wheelbarrows help on the dairy farm
At the door of the cowshed a player SHALL be able to load dung, and at bales straw. Dung tipped out at the dung heap and straw tipped out at the cowshed SHALL bring 3 Taler each.

#### Scenario: Take dung away
- **WHEN** a player loads dung at the cowshed and tips it out at the dung heap
- **THEN** the player gets 3 Taler and no heap stays on the ground

### Requirement: Wheelbarrows carry snow
In winter a player SHALL be able to load snow from pavements and streets, which clears that place. Tipped out it SHALL be a heap that counts for a snowman.

#### Scenario: Snow for a snowman
- **WHEN** a player tips out a full load of snow
- **THEN** there is enough snow to build a snowman beside it

### Requirement: Another player rides in a wheelbarrow
Another player SHALL be able to sit in an empty wheelbarrow that somebody pushes while it stands still.

#### Scenario: Ride along
- **WHEN** a player chooses "Hineinsetzen" beside a wheelbarrow that somebody holds
- **THEN** they sit in it and are pushed along until they get out

### Requirement: Whoever pushes something holds it
The handles of wheelbarrows and pallet jacks SHALL end at the hands of the figure that pushes them, below its face, in every direction and for grown-ups and children.

#### Scenario: Push to the side
- **WHEN** a player pushes a wheelbarrow to the left or to the right
- **THEN** both hands are at the ends of the handles and none of them is at the face
