# map-view Specification

## Purpose

Defines how much of the map the player sees and how the player changes it.

## Requirements

### Requirement: Player zooms out and in

The game SHALL let the player zoom in steps with the mouse wheel, by key, with two fingers and, on large screens, by buttons, on foot and in a vehicle.

#### Scenario: See a whole field

- **WHEN** the player zooms out as far as possible
- **THEN** at least 300 metres are in view on the longer side of the screen

#### Scenario: End of the steps

- **WHEN** the nearest or the furthest step is reached
- **THEN** the button that leads further is disabled

### Requirement: View widens with the speed

While the player drives, the view SHALL widen gradually as the vehicle gets faster and SHALL narrow again, more slowly, as it gets slower. It SHALL start from the step the player chose and SHALL NOT go beyond the furthest step.

#### Scenario: Drive off

- **WHEN** the player speeds up in a car
- **THEN** the view glides out and shows more of the way ahead

#### Scenario: Slow down

- **WHEN** the vehicle stops or the player gets out
- **THEN** the view glides back to the step the player chose

#### Scenario: On foot

- **WHEN** the player walks or sprints
- **THEN** the view keeps its width

### Requirement: Pixels stay sharp

At every step one pixel of the picture SHALL cover a whole number of pixels of the screen, and all pixels SHALL have the same size. While the view is widened by the speed, the edges of the pixels SHALL be smoothed instead, so that they do not flicker.

#### Scenario: Zoom out on a phone

- **WHEN** a player with a high-resolution screen zooms out
- **THEN** no part of the map is blurred

#### Scenario: Stop after a fast drive

- **WHEN** the view is back at the step the player chose
- **THEN** the pixels are as sharp as before the drive

### Requirement: Wide views do not stop the game

The game SHALL keep reacting while a wide view is drawn, and SHALL never show empty space inside the map. In the furthest view, houses, trees and fences SHALL be part of large pictures, so that fewer than 500 objects are in the scene.

#### Scenario: Zoom out for the first time

- **WHEN** pieces of the view are not drawn yet
- **THEN** a simpler picture of the map is visible there and the player can go on moving

#### Scenario: Look over the village

- **WHEN** the player zooms out as far as possible on a computer
- **THEN** the view is complete after about three seconds
- **AND** cars and people still pass behind houses and trees

### Requirement: New ground does not stop the game

The game SHALL draw the ground in the background and ahead of the player, so that no frame waits for it. Where the browser offers no background work, it SHALL draw at most one piece per frame.

#### Scenario: Walk, sprint and drive

- **WHEN** the player moves through parts of the village that were not in view before
- **THEN** no frame takes longer than 34 ms because of the ground

#### Scenario: Jump to another place

- **WHEN** an admin teleports
- **THEN** the view appears when the ground is there, after two seconds at the latest

### Requirement: Pictures take a limited amount of memory

The game SHALL reuse the textures of figures and SHALL drop pictures that were not seen for longest. The pictures of vehicles SHALL NOT take more than 16 MB beyond those in view.

#### Scenario: Stand still

- **WHEN** the player stands for ten seconds while animals and passers-by walk around
- **THEN** their steps do not make new textures again and again, at any step of the zoom

#### Scenario: Many vehicles turn

- **WHEN** ten vehicles are seen from all directions one after another
- **THEN** their pictures take at most 16 MB

### Requirement: Many vehicles do not slow the start

The game SHALL look for places for animals without measuring the distance to vehicles that are far away.

#### Scenario: Village full of vehicles

- **WHEN** the game starts and hundreds of vehicles stand in the village
- **THEN** a vehicle far from a place is skipped without measuring its distance
- **AND** a place counts as blocked exactly when it lies on a vehicle

### Requirement: The map is fetched while the title is shown

The game SHALL begin to fetch the files of the map when the page opens, not only after the tap on the title. If they are not there when the map opens, or could not be fetched, the map SHALL fetch them itself and SHALL say so if that fails.

#### Scenario: A slow connection

- **WHEN** a player looks at the title for a few seconds and then taps on it
- **THEN** the map opens without fetching its files again

### Requirement: The pictures of the map are unpacked beside the game

The pictures that come with the map SHALL be fetched and turned into numbers outside the page's own thread while the title is shown, and SHALL NOT be sent to the graphics chip. Where that is not possible, the game SHALL unpack them itself. The numbers SHALL be exactly those in the files in every browser, so they SHALL NOT be read from a canvas.

#### Scenario: The player taps on the title

- **WHEN** the map's pictures were unpacked while the title was shown
- **THEN** the map is built from them without fetching or unpacking anything again

#### Scenario: A browser without the means

- **WHEN** the helper cannot unpack the pictures
- **THEN** the map fetches and unpacks them itself and looks the same

#### Scenario: A browser that changes what is read from a canvas

- **WHEN** the browser alters the pixels that a page reads from a canvas
- **THEN** the map opens and is the same as in any other browser

### Requirement: Things in front of what moves are looked up once per frame

Where the game works out which things of the map stand in front of cars, people and animals, it SHALL look up the picture of each thing at most once per frame, and SHALL remember it for a short time while the thing looks the same.

#### Scenario: Many cars beside one hedge

- **WHEN** several cars drive past the same hedge in the furthest view
- **THEN** the hedge covers each of them as before
- **AND** its picture is looked up once for the frame

#### Scenario: A house is painted

- **WHEN** the walls of a house that hides somebody get another colour
- **THEN** the house is shown in the new colour at once

### Requirement: Large pictures do not stop the game

The picture of a building with more than 200 m² of ground SHALL be drawn beside the game where the browser allows it, and be asked for before the building comes into view. Whatever is drawn for the wide view beside the game SHALL only use drawing commands that work there.

#### Scenario: Walking towards a hall

- **WHEN** the player walks through the industrial area
- **THEN** no frame waits for the picture of a hall, which appears once it is drawn

#### Scenario: No helper

- **WHEN** the browser starts no helper
- **THEN** the map draws the hall itself when it comes into view

#### Scenario: A fallen tree in the wide view

- **WHEN** a closed way with a fallen tree comes into the wide view
- **THEN** the helpers go on drawing the ground

### Requirement: The ground takes little memory

What the game keeps in memory to know the ground of the whole map SHALL take at most 20 MB for the game and the same again for each helper that paints. The way in which it is kept SHALL NOT change what is seen or where one can walk and drive.

#### Scenario: Start the game

- **WHEN** the map with Mühlhausen and Uelzen has been loaded
- **THEN** land, edges and pavements together take at most 20 MB in the game

#### Scenario: Same ground as before

- **WHEN** any place on the map is asked for its land, its edges or its pavement
- **THEN** the answer is the number that stands in the pictures of the map

### Requirement: Helpers are ready before the map opens

The game SHALL start the helpers that draw the ground and work out the shapes of vehicles when the page opens, and SHALL give them what is seen first at the start. What is not needed to show the village, such as the view from above, SHALL wait until the village is shown. Where helpers cannot be started, the game SHALL do their work itself.

#### Scenario: The player taps as soon as the title is there

- **WHEN** the map is being built
- **THEN** the helpers draw the ground around the start meanwhile

#### Scenario: Another kind of vehicle is parked near the start

- **WHEN** a kind that the helper does not prepare is parked near the start
- **THEN** a test fails

#### Scenario: The mini map at the start

- **WHEN** the village has just appeared
- **THEN** the mini map is filled in shortly afterwards, without delaying the village

### Requirement: New pictures do not hold up a frame

Snow on the streets that comes into view and new pictures of people and animals SHALL be made over several frames when they take longer than a small share of one. Until its picture is ready, a figure SHALL show the one before.

#### Scenario: Drive through a street in winter

- **WHEN** the player drives along a snowy street and new pieces of it come into view
- **THEN** the pieces are prepared beside the view, and no frame waits for a whole piece

#### Scenario: The village appears in winter

- **WHEN** the map opens while snow lies on the streets
- **THEN** the streets in view are white as soon as the village is seen

### Requirement: Checks ask only what is near

What is in the way of the player SHALL be looked for only among the vehicles nearby, with the same answer as if all vehicles of the map were asked.

#### Scenario: Walk past a parked car

- **WHEN** the player walks against a parked car
- **THEN** it stops them exactly as before, however many vehicles the map has

### Requirement: The village settles in after it has appeared

What does not have to be there in the first picture, such as the animals, the bins at the street and the garbage trucks, SHALL be prepared in small parts after the village has appeared, so that it neither delays the start nor stops the game.

#### Scenario: Just after the start

- **WHEN** the village has appeared
- **THEN** the player can walk at once, and the animals near them are there shortly afterwards

#### Scenario: A horse that was left on another meadow

- **WHEN** the saved game has put a horse on a meadow before the animals are there
- **THEN** it grazes there, and not at its own pasture as well
