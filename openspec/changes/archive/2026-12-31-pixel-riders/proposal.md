# Proposal

Issue: #295

## Why

On foot the character is a pixel figure. On a bicycle, a skateboard, inline skates or in a go-kart it turns into a small 3D model with stripes on helmet, arms and legs, a long view onto its head and hardly a face. That looks like another game.

## What Changes

- Riders stay 3D and turn with their vehicle, but have the measures, the face and the flat colours of the figure on foot, with a round head and helmet.
- This goes for the player, for other players and for the postman on the bicycle.
- Vehicles themselves stay as they are.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `vehicles`: how riders look.

## Impact

- **Code**: `frontend/src/vehicles/` (`model.ts`, `rider.ts`, `bicycle.ts`, `skateboard.ts`, `skates.ts`, `kart.ts`, `delivery.ts`)
- **Server**: none
