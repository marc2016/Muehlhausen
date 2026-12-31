# Design

## Context

`MapScene.ts` is changed by several branches at the same time. The controller has six buttons, and on foot L2 and R2 are free.

## Goals / Non-Goals

**Goals:** eight devices that work on a computer and on phones, alone and together, with one button and no new menu.

**Non-Goals:** buying or losing devices, using them in houses or vehicles, sharing pictures.

## Decisions

### One device in hand, one button

The bag chooses the device, and a single button uses it. Eight buttons would not fit on a phone. The torch is in hand at the start, so that nobody is left in the dark without knowing what to do. It stays on when another device is taken in hand, so that one can fish at night.

### A folder of its own

`gear.ts` holds what the devices do and knows nothing of Phaser, so it can be tested. `look.ts` draws the figure with a device, `effects.ts` the kite, the line, the sparks and the rings. `MapScene.ts` only passes on what they need.

### The picture of the figure includes the device

The device is drawn into the picture of the figure, on a wider canvas with the feet in the same place. So depth, zoom and the other players work as before.

### The album stays in the browser

A saved game may have 16 KB on the server. Pictures are kept as JPEG in the browser's storage, one album for each account, and can be downloaded.

### Message

`gear: {held, on, lamp}` in a position: the number of the device in hand, whether it is in use, and whether the torch is on. It is left out when nothing is in hand. Everything else that is seen follows from it.

## Risks / Trade-offs

- [Rolling update: an old server gets the new field] → Unknown fields are ignored by it, the devices are just not seen by others.
- [The browser's storage is full] → The oldest pictures give way.
