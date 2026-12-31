# Design

## Context

Machines of CI have no graphics chip and differ in speed. Many pull requests wait for the checks, so a measurement that varies must not stop them.

## Decisions

- **Playwright with Chromium against `vite preview`.** Without the backend this is the same as the preview of the game. For the forbidden connection the answers about the account are made up, because only a signed-in player connects.
- **Figures from the debug display.** It already splits the game's own work by part. The test opens it as an admin of the preview does, so the game needs no code for the test.
- **Limits of several times the usual value.** They catch a change by a factor, not by some per cent. The figures of every run are in its log, with the part that took the time.
- **Up to three tries.** A busy machine makes a run slower by chance; a slow game is slow every time.
- **A job of its own.** It runs beside the other checks, and the images wait for it.
- **The same day and weather in every run**, a dry summer afternoon.

## Risks

- A slower game that stays within the limits is not noticed. The log shows it.
- Chromium's phone emulation is not Safari on an iPhone.
