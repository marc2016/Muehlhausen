# Design

## Context

Browsers play sound only after the first tap or key. The player walks, drives and enters houses in two scenes, and the map sleeps while the player is inside.

## Goals / Non-Goals

**Goals:** sound that fits the pixel look, costs no download and can be turned off at any time.

**Non-Goals:** sounds of other players, reactions to the horn, a volume slider.

## Decisions

### Everything is made with Web Audio

Effects are short recipes of tones and filtered noise, and pieces of music are notes that simple instruments play. Nothing is loaded, there is no licence to keep track of, and the engine can follow the speed. Recorded or generated music would sound richer, but it needs a key and several megabytes; it can replace the notes later without touching the rest.

### One place listens to the map

The class `Ears` compares each picture with the one before and decides what is heard. The rules of movement, vehicles and animals stay free of sound.

### Nothing is built up while there is silence

While the sound is locked, turned off or the page is hidden, no sounds are created. Otherwise all of them would play at once when it comes back.

### The button has three states

Many players like effects but not the same music for hours, so silence is not the only choice.

## Risks / Trade-offs

- [Music from code sounds plain] → Few voices, long pauses, and a button to turn off only the music.
- [Many rockets at New Year] → The same sound starts at most once in a short while.
