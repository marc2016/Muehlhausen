# Proposal

Issue: #249

## Why

Felling many trees with four strikes of the axe each takes long. The owner asked for a chainsaw, saw pictures of it first, and chose the orange one with everything that the pictures showed.

## What Changes

- The bag offers a chainsaw. While its button is held it runs, and a tree within reach falls after one second. Whoever keeps holding and walks on fells one tree after the other.
- After felling with the saw the trunk lies beside the stump. Sawing it up gives as much firewood again.
- The figure puts on a helmet with ear muffs and a visor while the saw runs. Sawdust flies, and the engine can be heard.
- All players see the trunks, the sawdust and the running saws of others.
- A player can have 120 felled trees at a time instead of 40, because the saw is so much faster.

### Assumptions (not yet confirmed by the owner)

- A trunk and the sawdust are gone after ten minutes, and each player can have ten of both.
- The saw needs no fuel and is there from the start, like the other devices.
- The bag still holds 30 pieces of firewood.

## Capabilities

### Modified Capabilities

- `devices`: the chainsaw.
- `village-marks`: trunks that can be sawn up.

## Impact

- **Frontend**: `gear/`, `marks/`, `MapScene.ts` and a sound.
- **Backend**: two more kinds and a higher limit in `Marks.java`. The table stays as it is.
