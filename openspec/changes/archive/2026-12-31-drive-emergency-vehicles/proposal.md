# Proposal

Issue: #79

## Why

The owner wants the police and the rescue service in the village, with two helicopters that one can fly. He chose the vehicles from pictures.

## What Changes

- A patrol car, a police van, an ambulance and the car of the emergency doctor stand spread over the village. They drive like the other vehicles and have blue lights and a siren like the fire engine.
- A police helicopter and a rescue helicopter stand on painted pads. The player takes off, flies over houses, trees and water, and lands where there is room.

### Assumptions (not yet confirmed by the owner)

- There are no missions, patients or chases.
- The vehicles stand at the sports grounds, at the parish hall and near the start until the town of Unna is on the map with its police station.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `vehicles`: adds emergency vehicles and flying.

## Impact

- **Code**: models in `rescue.ts` and `helicopter.ts`, flight and several pictures per vehicle in the fleet, sounds.
- **Protocol**: what a player drives may carry `air: true`.
