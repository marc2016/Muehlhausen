# Design

## Context

Both images are built for all platforms before either is pushed. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** a refusal that passes does not leave the owner with old images.

**Non-Goals:** another registry.

## Decisions

### A script with a loop

A step of an action cannot repeat itself without a further action from somebody else. The builder keeps what it has built, so another try only pushes. The alternative, starting the whole run again, repeats all tests.

## Risks / Trade-offs

- [A real lack of permission is found later] → Five tries take about four minutes, then the run fails as before.
