# Design

- `fleet.home` finds the nearest empty motorhome within the distance from which one can get in at the wheel, so both buttons appear together.
- `fleet.opens` decides about walking in. It needs the player to walk towards the door or the back, so nobody who walks past gets in by accident.
- Whoever leaves still comes out of the door on the right-hand side, where the inside has it.
- The list of vehicles has the same order for all players, also online. A vehicle that is missing on some days would shift it, so the test compares the whole list in Advent with that in summer.
