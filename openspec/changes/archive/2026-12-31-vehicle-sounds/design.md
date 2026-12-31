# Design

- **Made in code, like all sounds.** An engine has to follow speed, load and gears without a gap, which recordings or generated clips cannot do.
- **One recipe for all.** The player's vehicle and the passing ones use the same `Motor`. Whether an engine has gears, air brakes or a warning stands in its entry in `motor.ts`.
- **At most four passing vehicles.** Each keeps its voice as long as it is among the loudest, so that nothing jumps. Voices are made when they are first needed.
- **A little slack between gears.** A gear is left only when the speed has clearly fallen, or the engine would switch to and fro at an even speed.
