# Proposal

Issue: #320

## Why

The game draws one pixel for every pixel of the screen, about 1200 x 2600 on a new iPhone. Whether that is what makes a phone slow or warm cannot be measured without a graphics chip, and the debug display only measures the work of the scripts. The owner needs a way to try it on a real device.

## What Changes

- The admin menu gets a button "Halbe Auflösung" beside the debug display. It is remembered on this device, the game starts again, and from then on it draws half as many pixels each way; the browser enlarges each to two by two pixels of the screen, without blur. "Volle Auflösung" switches back.
- The debug display names it under "Bildschirm", so that copied values say which of the two was measured.

In the test browser, which draws without a graphics chip, a phone-sized screen went from 9 to 23 pictures per second with it. That says that pixels cost, not how much on a real phone.

### Left out

- Making it the default, or choosing it by device. That depends on what the owner measures.
- With half the pixels the nearest view shows a little less of the village (one pixel of the art is four instead of three pixels of the screen on a phone with three pixels per point), because the steps of the zoom are whole numbers.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `debug-display`: admins can halve the drawing size to compare.

## Impact

- **Code**: `frontend/src/screen.ts`, `debug/panel.ts`, and `main.ts`, `MapScene.ts`, `TitleScene.ts`, `controls.ts`, which ask `pixelRatio()` instead of the screen.
