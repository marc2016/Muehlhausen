# Design

## Decisions

- **Higher limits instead of none.** Cleared places last two hours. 600 pieces are about three minutes of pushing without a break, or a kilometre of lane. Working out which heaps are seen takes about 1.4 ms with all 600 in view, on a desktop computer.
- **Index of a sheet.** `%` is negative for places with x below 0, so the first row of each sheet was never written and read as no time at all. The place on the sheet is now counted from the corner of the sheet.
- **Pace of changes.** The server remembers when the next change is due and lets a player be up to 0.8 seconds ahead, which is five changes at once. Over time nobody gets more than five in a second, as before.

## Risks

- The marks that a player gets when joining can be more than before. They are sent in pieces of 300, as before.
