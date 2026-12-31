# Design

## Context

Vehicles are models of small cubes that show the direction they point to; the character on foot is drawn by hand for four sides.

## Goals / Non-Goals

**Goals:** riding looks right in every direction and feels lighter than driving.

**Non-Goals:** more tricks, carrying the skateboard, points for tricks.

## Decisions

### The rider is a model too

The hand-drawn character has only four sides and would not fit a bicycle that turns. The rider is therefore made of the same cubes as the vehicle, in the clothes and proportions of the character on foot.

### Light vehicles turn on the spot

Going backwards for long looks wrong on a bicycle. Nearly standing, bicycle and skateboard turn around instead, and they only back off a little when their front is stuck.

### A jump is a row of pictures

The model is lifted while its shadow stays on the ground. The vehicle itself keeps rolling and meets obstacles as before.

## Risks / Trade-offs

- [Many bicycles are more to draw] → Only those in view are shown, and all of one colour and direction share a picture.
