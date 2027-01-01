# Proposal

Issue: #449

## Why

On a tablet cars are hard to drive: whoever pushes the joystick to steer also makes the car go in that direction, or backwards. The owner wants the joystick to only steer, and to drive with R1 and R2.

## What Changes

- On touch screens the joystick only steers motor vehicles and boats. R2 gives gas, R1 brakes and then goes backwards.
- The horn moves from R1 to L2, where the brake was.
- Without a pedal the vehicle rolls to a stop. It can be steered meanwhile.

### Assumptions (not yet confirmed by the owner)

- R2 is gas and R1 is the brake, not the other way round.
- The vehicle still turns to where the joystick points on the screen, not to its own left and right.
- Bicycles, skateboards, skates, sled and wheelbarrow still go where the joystick points, and helicopters fly there. On those with a brake it is on R1, too.
- A finger that is dragged over the map also only steers.

## Capabilities

### Modified Capabilities

- `touch-controls`: the joystick and the pedals in vehicles.
- `devices`: the brake is on R1.

## Impact

- **Code**: `controls.ts`, `pad/`, `MapScene.ts`. Keyboard and server do not change.
