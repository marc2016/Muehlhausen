# Smaller sign on the taxis

Issue: #490
Version: patch

## Why

The yellow sign on the roof is almost as wide as the car, which looks wrong.

## What changes

- The sign is less than half as wide as the car and four units high, on both taxis.
- The word on it is written in the finest pixels. The large word on the doors stays, so that a taxi is still recognised from afar.

## Impact

`frontend/src/vehicles/taxi.ts`, and with it the picture in the app "Rufen".
