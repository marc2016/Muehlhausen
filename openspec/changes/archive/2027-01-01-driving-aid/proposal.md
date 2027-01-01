# Help with driving: streets lead, soft steering, a view that looks ahead

Issue: #543
Version: minor

## Why

Cars were very hard to steer. 57 % of the length of the streets runs more than 5° off the eight directions of the keys, so holding a key kept a car on the street for about half the time. A phone held upright shows about 24 m to the side while a car goes 90 km/h. And the steering turned at its full rate for the smallest correction. Marc tried a preview with a driving aid and found it better.

## What Changes

- A driving aid, on by default, with a switch in the options of the phone in the game, kept in the browser.
- With it, a street leads a motor vehicle whose driver steers roughly along it (within about 35°), and turns it a little back towards its middle. Steering across it, and away from streets, stays free.
- Small corrections steer softly, and a fast vehicle turns a little slower.
- In the streets of the village motor vehicles go at 68 % of their top speed, and at full speed on main roads.
- The view looks ahead of a fast vehicle, by up to 30 % of the shorter side of the screen.
- On touch screens a second switch lets the joystick steer like a wheel: left and right of the driver.

## Capabilities

### Modified Capabilities

- `vehicles`: driving with help

## Impact

- `frontend/src/vehicles/guide.ts`, `handling.ts`, `drive.ts`, `fleet.ts`
- `frontend/src/MapScene.ts`, `frontend/src/phone/phone.ts`
