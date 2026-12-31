# Design

## Context

A vehicle is a model of small cubes in a list that is the same in every game. Trailers follow behind; nothing has been carried so far.

## Goals / Non-Goals

**Goals:** a car goes up by a winch that can be seen, and every player sees the same.

**Non-Goals:** missions, damage, vehicles other than cars and go-karts.

## Decisions

### One number says how far the car is up

It runs from 0 on the ground to 1 ready to go. The bed, the place of the car, its height and the rope all follow from it, so others need only this number. Going down is the same way back to a place straight behind the truck.

### On the bed the car and the truck are one model

The cabin then hides what is behind it, from all sides, and the shadow is right. While the rope pulls, the car is a picture of its own above the truck, because there it changes its place all the time.

### Room is checked before the bed moves

The button is there only if the bed and the car have room all the way. Nothing can get stuck halfway, and the truck stands still until loading is over.

### The new vehicles come last in the list

As before, so that the numbers of the others stay.

## Risks / Trade-offs

- [The driver leaves the game halfway] → The car goes to the nearer end on its own.
- [Two players want the same car] → Who drives it has it; a second truck gets nothing.
- [Someone who joins later sees a parked car at its first place] → As with all vehicles that nobody drives.
