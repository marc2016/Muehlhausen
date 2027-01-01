# Proposal

Issue: #409

## Why

From December to February the whole village is white, day after day. The owner asked whether snow has to lie all the time, and chose the pale grass (draft A) for the days without it.

## What Changes

- In winter snow lies for three to six days, melts for one, and stays away for three to six. From 23 December to 2 January it always lies.
- While it melts, patches of snow lie on the grass and the fields; roofs, paths and streets are free. Without snow the grass is pale, the trees are bare and the fields are earth or young grain.
- Sledges, snowballs, snowmen, shovelling, the winter service and tracks need snow. Without it the game says so, and it rains now and then instead of snowing.
- The lake stays frozen all winter, with skates and hot cocoa, and people keep their winter clothes.
- Admins can let snow lie, melt or stay away in the menu for the time, or let it come and go.

### Assumptions (not yet confirmed by the owner)

- The lengths of the spells, the white days around Christmas and the lake that stays frozen were proposed to the owner, who has only chosen the grass so far.
- Snow comes and goes at four in the morning.
- Snow that an admin lets fall in winter also lies on the ground.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: snow comes and goes in winter.
- `weather`: it rains in winter while no snow lies.
- `day-and-night`: admins set the snow.
- `winter-service`, `snow-tracks`, `pavement-clearing`, `snowballs`, `vehicles`, `navigation`: what needs snow is there only while it lies.

## Impact

- **Frontend**: `snow.ts` and `calendar.ts` say whether snow lies; the drawing code knows the new look `kahl`; the menu for admins gets a choice.
- **Backend**: the setting for the time gets a column `snow` (migration V15).
