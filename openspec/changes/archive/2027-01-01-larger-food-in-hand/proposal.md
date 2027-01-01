# Draw food and drinks in the hand larger

Issue: #602
Version: patch

## Why

Food and drinks in the hand are so small that one can hardly tell what they are. The owner asked for them to be somewhat larger.

## What Changes

- Food and drinks in the hand and at the mouth are about half as large again, for the player, other players and villagers.
- They are drawn after the rest of what a figure holds has shrunk to its size, so that none of their details are lost twice.

## Capabilities

### Modified Capabilities

- `snacks`: food in the hand is large enough to recognise

## Impact

- `frontend/src/gear/look.ts` and `play/things.ts`
