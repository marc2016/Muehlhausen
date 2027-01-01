# Design

## Context

A trial in a copy of `tools/map/` built 1.3 square kilometres of the old town with the scripts of today in 112 seconds. The streets were right, but the market place became a lawn, large town houses became halls, gardens filled every gap, and 288 of 1,479 buildings had no room because they stand close together or at an angle. The class `trunk` of streets is unknown to the scripts. Aerial images of the whole area are at hand; street photos have not been looked at yet.

## Goals / Non-Goals

- Goal: a third part of the map, built on its own, that changes nothing in the two others.
- Non-goal: rooms, shops, jobs, buses and stopping trains (#585), and the rest of the town up to the A 1.

## Decisions

- **A part of its own, `area_town.py`**, x from -3136 to -960 and y from 0 to 2560, with a small overlap. `join.py` learns to sew any part to what is there already. The town is joined last of all, after the halls, so that no house changes its number.
- **Town rules only inside the old wall.** A polygon along the ring streets says where paving instead of grass, town houses instead of halls and no gardens apply. Outside, the rules of the village suit the streets of houses.
- **Rows instead of single houses.** In the old town touching buildings of a block are laid out as rows along their street, each at its real width and place, moved by a few metres if they would overlap. That keeps buildings that find no room today.
- **Places by hand.** Church, fountain, station, town hall, police, hospital and the rest get their look from a file, like the school and the fire station; the numbers for it come from the aerial images and, where there are any, from Mapillary. No photo becomes part of the game.
- **The town is built in quarters at the same time**, so that the map still builds in a few minutes.

## Risks / Trade-offs

- [More houses, cars and people slow the game] → only what is near is worked out; the browser test gets a stop at the market place with the limits of today.
- [The download grows, by about 1.5 MB packed as an estimate from the trial] → it begins while the title is shown; measured before the merge.
- [Other pull requests change the same map] → the town lies in files of its own, and the map is built again after each merge of `main`.
- [The made-up look of the market place disappoints] → Marc sees a picture of the real result before the merge.

## Migration Plan

The pull request is merged as one, once the whole area is done. Going back means going back to the image before it; saved games stay valid, except for characters that stand in the town.
