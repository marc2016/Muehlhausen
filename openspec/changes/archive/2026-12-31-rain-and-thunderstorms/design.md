# Design

## Context

Snow follows from the time alone (`snow.ts`), so that all players see the same without a message. The time that an admin sets reaches everybody by a message of type `time`.

## Goals / Non-Goals

**Goals:** weather that is the same for all, that changes softly, and that an admin can set at once.

**Non-Goals:** real weather data, fog, hail, effects on walking and driving, clothes and umbrellas (#119).

## Decisions

### The time decides, unless an admin does

Each hour has one shower at the most. Whether, when, how long and what kind follows from the number of the hour. What an admin chose comes with the message about the time, because both reach the games at the same moments: at the start, at each change and now and then.

### Showers go by a clock that never runs faster

With days of a few minutes a shower would last a second. The weather therefore uses the time in the village as it was set, going on at the pace of the real time.

### The view follows the weather

The scene keeps the weather that it shows and moves it towards the one that is meant. A choice in the menu is seen within seconds without a jump, and puddles dry slowly.

### Clouds use the layer of the night

The layer that darkens the night takes the light of the clouds too, so lamps and headlights also shine through a thunderstorm.

### Lightning follows from the real time

All players see a stroke at the same moment, at most one in 4.5 seconds. It flickers once and lights the view only partly, for people who are sensitive to flashes. The thunder comes later the further away it is.

## Risks / Trade-offs

- [Many drops cost time on slow phones] → Their number is capped, as with the snow, and does not grow in a wide view.
- [Other changes add migrations at the same time] → The number of the migration is agreed on with them before the merge.
