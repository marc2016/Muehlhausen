# Proposal

Issue: #513
Version: minor

## Why

The Osterfeldschule (Zum Osterfeld 9) stood in the village as a few halls and houses on a lawn, with garden gnomes and nobody in it. The owner wants the school in detail: rooms, children, the real times of lessons and breaks, and lessons that one can watch.

## What Changes

- The ten buildings of the school look like one school of brick with low roofs, as on the aerial image: gym with solar panels, connecting wings, a flat green roof with skylights, red tiles in the east. They keep their place and their number.
- A paved schoolyard with painted games, tables for table tennis, benches and bicycle stands, an inner court, parking spaces and a playground take the place of the lawn.
- The entrance leads inside: seven classrooms, gym, reading room, care, staff room, office, toilets and the hall.
- 70 pupils, seven teachers, two carers, a secretary and a caretaker, all invented, follow the times that the school publishes. School holidays of North Rhine-Westphalia until 2030, public holidays and weekends are free.
- In a lesson the teacher asks, hands go up, somebody answers, and the board shows it. The player can take a free seat and put up a hand.
- In the breaks the pupils are in the yard, and inside when it rains. In the morning they come along the street, and after their last lesson they go home or to the care.
- The school is a place to be led to.

### Assumptions (not confirmed by the owner)

- There are no photos of the building in Mapillary or on the website. Fronts, rooms, furniture, playground, people and the subjects of each lesson are invented, and the logo of the school is not used.
- Seven classes as in 2024/25, with ten of the children in each.
- Two in five children stay for the afternoon.
- The school can be entered when it is closed, and is empty then.
- Three small houses from OpenStreetMap at the south-western corner stay, although the aerial image does not show them.

## Capabilities

### New Capabilities

- `school`: the Osterfeldschule, its times, rooms and people.

### Modified Capabilities

None.

## Impact

- **Map**: `tools/map/school.py` and `source/school.json`, applied last, so that nothing else moves.
- **Frontend**: `frontend/src/school/`, with small hooks in `HouseScene`, `MapScene`, `map.ts` and `places.ts`. Children of the village are now at home during the school holidays.
- **Backend**: none.
