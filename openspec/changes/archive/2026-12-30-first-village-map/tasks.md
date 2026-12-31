# Tasks

## 1. Map from OpenStreetMap

- [x] 1.1 Download the area and store a snapshot in `tools/map/source/`, and verify that only OpenStreetMap features are in it
- [x] 1.2 Build the map into `frontend/public/map/`, and verify with tests that a rebuild changes nothing, streets are free of obstacles and every street can be reached by car
- [x] 1.3 Draw the map in the look of the drafts on a preview page, and verify in a browser on a desktop and a phone size, including the drive below the railway
- [x] 1.4 Describe in `tools/map/README.md` how to rebuild and preview the map, and verify the commands run as written
- [x] 1.5 Widen the streets, pave them with asphalt and add pavements, façades, fences, traffic lights, zebra crossings and gardens, and verify with tests that fences and parked cars leave the streets free and in a browser that the preview shows them
- [x] 1.6 Read roof colours, solar panels, pools, trees and fields from the aerial images, and verify that they lie on the outlines of the buildings
- [x] 1.7 Draw the art with twice the resolution, add German street furniture and signs and show the heights, and verify with tests that signs stand near their streets and off the road, and in a browser in all four seasons

## 2. In the game (after #2)

- [x] 2.1 Move the renderer from `tools/map/preview/` to the frontend in TypeScript and draw the ground as Phaser textures, and verify that the game shows the same picture as the preview
- [x] 2.2 Let the player walk with the keyboard and by touch, and verify that buildings, trees and water stop the character
- [x] 2.3 Show the credit to OpenStreetMap in the map scene, and verify that it is visible on a desktop and a phone size
- [x] 2.4 Run the map tests in CI, and verify that they fail when the committed map is out of date
- [x] 2.5 Go through the whole village for things that make no sense, and verify with tests that doors are free, fences do not cross, traffic lights take turns and no tree stands on a sports ground

## Workflow follow-up

- Archive the change in the pull request that closes #3.
