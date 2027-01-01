# Design

- `needsPedals` in `controls.ts` is true on touch screens as long as no key is held, so a keyboard on a tablet drives as before.
- Without a pedal `roll` in `pad/pedals.ts` turns the joystick into a `Wheel` without gas. `drive` then lets the vehicle roll out and turns it only while it moves.
- `held.brake` is now R1. On foot L2 uses the device in hand, which is the separate `held.use`.
- The help stays until the first pedal is pressed, so that nobody who starts with the joystick misses where the gas is.
