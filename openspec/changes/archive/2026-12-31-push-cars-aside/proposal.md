# Push cars aside

Issue: #174

## Why

Whoever drives against another vehicle gets stuck in front of it. Marc wants to push it aside.

## What Changes

- A driven vehicle pushes others in its way, parked or driven by a villager. Heavier ones go slower, and one car pushes the next.
- Nothing is pushed into houses, fences or water. A bicycle or a skateboard pushes nothing, and a helicopter stays where it is.
- The other players see the pushed vehicles at their new place.

## Impact

- Specs: `vehicles`, `multiplayer`
- Code: `frontend/src/vehicles/shove.ts`, `drive.ts`, `fleet.ts`, `frontend/src/online/`, `Village.java`
