# Vehicle sounds

Issue: #310

## Why

Only the vehicle of the player could be heard, and its engine did no more than follow the speed. The cars of the villagers, the buses, the post, the winter service and other players drove by in silence, and the parcel van had no engine sound at all.

## What Changes

- An engine starts with its starter, changes gears, works harder while it speeds up, and dies away when the player gets out. Large engines start more deeply.
- Tyres squeal in fast bends and when braking hard on the street. Wheels sound different on gravel, grass, snow and wet streets.
- Buses and trucks let air off when they stop. Large vehicles and the parcel van beep when they go backwards.
- The four loudest vehicles that others drive near the player are heard, from the side on which they are. Helicopters are heard from further off.
- Villagers who honk are heard.

## Capabilities

### Modified Capabilities

- `sound`: engines, tyres, brakes, and the vehicles of others

## Impact

`frontend/src/sound/` holds the sounds; `MapScene`, `Fleet`, `Traffic` and `Service` tell what drives. The server and what it sends do not change, so the horn of another player is still not heard.
