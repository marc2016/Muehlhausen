# Proposal

Issue: #69

## Why

The owner wants an extensive range of farm machinery. They chose from a proposal with pictures: all machines, and they leave visible traces on the fields.

## What Changes

- Ten implements for the tractors: plough, disc harrow, seed drill, sprayer, slurry tanker, manure spreader, mower, rake, round baler and loader wagon.
- Four machines to drive: a large tractor, a forage harvester, a beet harvester and a telescopic loader.
- Machines change the ground they work on: furrows, fine soil, seed in rows, stubble, straw, mown grass, swaths, slurry and dung. The baler drops round bales, which vehicles roll away. The combine harvester reaps now.
- G or a button lowers, unfolds or switches on a machine, and back.

### Assumptions (not yet confirmed by the owner)

- Nothing grows, and nothing is stored or sold.
- The traces last until the game is loaded again. Players who are online together see each other's work from the moment they join.
- The sprayer shows its spray but leaves no trace, and the telescopic loader only drives.

## Capabilities

### New Capabilities

- `fields`: what machines do to the ground.

### Modified Capabilities

- `vehicles`: adds the machines and how they are lowered and unfolded.

## Impact

- **Code**: a new folder `frontend/src/farm/`, models in `frontend/src/vehicles/`; drawing a vehicle gets two to three times as fast.
- **Protocol**: what a player drives may carry `work: true`.
