# Design

## Context

The controller already follows each finger on its own, and R2 is the pedal for gas in vehicles, held or not. On foot R2 did nothing.

## Goals / Non-Goals

**Goals:** running, sprinting and jumping at once with two thumbs; a bar that takes no room on small phones.

**Non-Goals:** stamina for bicycles, food or drink that restores it, saving it.

## Decisions

### R2 is held or tapped

R2 and B lie under the same thumb, so holding R2 would keep most people from jumping. Holding works as in other games for whoever uses more fingers; a tap keeps the sprint on until the joystick is let go, the stamina ends or R2 is tapped again.

### The bar floats above the character

The displays at the edges already fill small phones. Above the head the bar is where the player looks, and it is gone while nothing is missing.

### Others need no new message

They see the place change faster and move the legs accordingly.

## Risks / Trade-offs

- [Windows asks about sticky keys after Shift was pressed five times] → Holding the key does not cause it, and each player can turn the question off.
