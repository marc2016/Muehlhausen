# Design

## Decisions

- **The current follows the lines of OpenStreetMap.** `world.json` now holds the streams in the direction of their water. Every pixel of a stream knows how far down and across it lies, so waves run along the bends.
- **Movement is a layer of its own.** The ground is drawn once; short strokes of light drift above it. This costs a few hundred small rectangles per picture instead of new ground.
- **The width is drawn, not measured.** OpenStreetMap has no width for these streams. The Mühlbach is about 3.4 metres wide, wider than in the photos, so that it reads as the main stream.
- **The plants are typical, not mapped.** Only the kinds come from the photos and from the region; where each one stands is made up.

## Risks / Trade-offs

- [The footbridge of the photo has no known place] → Every path across a stream gets a bridge in its style.
