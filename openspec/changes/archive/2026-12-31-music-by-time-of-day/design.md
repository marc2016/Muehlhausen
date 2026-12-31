# Design

## Context

The music is written down as notes in the code and played by simple instruments made with Web Audio.

## Decisions

### Own melodies, not one melody at different speeds

A melody that is only played slower at night soon sounds the same. Mornings have a flute or bells, evenings a warm reed, and nights slow bells with one soft note per beat.

### Fixed hours, not the height of the sun

In December the sun is up for less than eight hours. By the sun, the piece for the night would play for most of the day. Fixed hours also match what the player reads on the clock.

### The piece fades when the time changes

Waiting for its end could take two minutes, and an admin who sets the clock would think that nothing happened. A piece plays for at least 20 seconds, because an admin can make a day last only minutes.

## Risks / Trade-offs

- [Generated recordings would sound richer] → They cost several megabytes of download; they can replace the notes later.
