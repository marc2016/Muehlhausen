# Proposal

Issue: #520
Version: minor

## Why

The owner wants feasts in the village, such as a Christmas party, a barbecue at the fire brigade and a summer party, which are announced on posters and then really take place.

## What Changes

- Six feasts through the year, each on a day that follows from the date: Knutfest (second Saturday in January), Easter fire (Holy Saturday), dance into May (30 April), barbecue of the fire brigade (third Saturday in June), summer party (second weekend in August) and Christmas party (third weekend of Advent).
- From two weeks before, every second poster lamp announces the next feast with its date. Seen large, the poster says when and where it is, and shows the way there.
- On the day, stalls, tables, lights and, depending on the feast, a fire, a band, a maypole or a bouncy castle stand there. Villagers come, eat, drink, dance and talk, and go home at the end.
- Players buy at the stalls while the feast is on, sit down at the tables and hear the music. Bratwurst and children's punch are new.
- On the day the phone tells of the feast, the to-do list asks to visit it, and the map shows it.

### Assumptions (not yet confirmed by the owner)

- The Knutfest, the Easter fire and the dance into May are suggestions in addition to the three feasts that the owner named.
- All dates, hours and prices.
- The places: the meadow at the fire station, the car park in the street Zum Osterfeld and the lane by the Mühlbach. There is no village square yet; the feasts can move there once there is one.

## Capabilities

### New Capabilities

- `village-feasts`: when feasts are, what goes on there, and how players hear of them.

### Modified Capabilities

- `village-map`: posters announce feasts.

## Impact

- **Code**: new folder `frontend/src/feasts/`; small hooks in `MapScene.ts`, `map.ts`, `posters.ts`, `posterview.ts`, `goods.ts`, `pantry.ts`, the music, the notifications and the places of the map. Map data and server stay as they are.
