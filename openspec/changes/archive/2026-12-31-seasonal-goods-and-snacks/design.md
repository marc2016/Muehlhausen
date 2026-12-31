# Design

## Decisions

- **The village clock decides, not the season.** An admin who sets another time also sees the goods of that time. The season alone would not tell Christmas from February.
- **Easter is calculated**, because its date moves; Lent and the weeks after it follow from it. A test goes through several years and checks that there are always one to three goods.
- **Food in hand uses the field of the device in hand.** The server passes on numbers below 100 without knowing them. Devices count from 0, food from 50, so both lists can grow. An old page that is still open shows an empty hand.
- **Food is used up only when it is eaten.** Whoever gets into a car in between keeps it.
- **A pumpkin does not burn down**, like the sparkler that never runs out.

## Risks

- New food has to go to the end of its list, as new devices do, because messages count the places.
