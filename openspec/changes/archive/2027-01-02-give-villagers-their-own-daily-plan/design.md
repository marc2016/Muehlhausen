# Design

## Plans are computed, not stored

`plansOf(door, date)` in `map/plans.ts` returns, for everybody behind a door, the times they are out of the house and what for. Like the households it is a pure function of the number of the door and the date, so every visit and every player's game agree without saving anything. The job, the hours of work, who walks the dog and the shopping days come from numbers that do not depend on the date; only small things (a walk, a visit, a few minutes) change from day to day.

Work and school are placed first. Everything else is put where it fits: not before getting up, not after bedtime, and with a quarter of an hour between two trips. A round with the dog that does not fit is tried before or after work and then with the other adult.

## Life follows the plans

`Life` no longer draws a reason and then somebody for it. It asks the households around the view who is out by plan now and has not been seen to come home, and picks one of them. In the first half of a trip they leave by their door or are on the way; in the second half they come from out of view and go home. To and from work they are seen for 24 minutes each; in between they are away.

Only a few doors are near the view, so people from up to 250 m away come past as well, starting out of view. Those who live near are three times as likely. The limit of ten and the share by hour from `routine.ts` stay as the upper bound, and so does the rule of one search for a way in each picture.

`Life.company` uses the same question, so whoever is out by plan is not at home.

## Kept as it was

- On New Year's Eve the grown-ups are out again and again while the party lasts.
- Children are not out in the dark, so in winter they are not seen on the way to school.
- In rain and in the dark most do without their walk; the dog goes out anyway.
- The cars on the streets still follow the table in `routine.ts`.

## Not done

- Villagers do not take the bus or the train to work (#356).
- What people do at home does not follow the plan yet.
