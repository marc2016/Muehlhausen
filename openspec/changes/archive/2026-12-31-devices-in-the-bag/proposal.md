# Proposal

Issue: #108

## Why

The owner wants devices in the bag, for example a torch, and chose all eight that were proposed with pictures. So far the bag only shows what was found, and at night everybody has a torch that cannot be switched off.

## What Changes

- The bag shows eight devices. The player takes one of them in hand and uses it with the key T, a button on the screen or L2 on the controller.
- Torch: on or off. Nobody has light by itself any more.
- Binoculars: look around further away while standing still.
- Camera: takes a picture of what is in front; the pictures are in an album in the bag.
- Metal detector: beeps faster the closer a find is.
- Fishing rod: catches fish in the streams.
- Net: catches butterflies and dragonflies.
- Kite: flies while the player walks or stands.
- Sparkler: burns for a while and gives light.
- The other players see the device in hand, the light, the kite and the sparkler.

### Assumptions (not yet confirmed by the owner)

- Everybody has all devices from the beginning, and sparklers never run out.
- Caught animals are counted in the bag and let go again.
- The album holds the newest 20 pictures and stays in this browser, because saved games on the server are small.
- Devices work outside and on foot only.

## Capabilities

### New Capabilities

- `devices`: taking devices in hand and using them.

### Modified Capabilities

- `day-and-night`: the torch shines only when it is switched on.
- `multiplayer`: the others see the devices.

## Impact

- **Frontend**: new folder `frontend/src/gear/`, small additions to `MapScene.ts`, the bag, the saved game and the sounds.
- **Backend**: `Village.java` passes on an optional field `gear`.
