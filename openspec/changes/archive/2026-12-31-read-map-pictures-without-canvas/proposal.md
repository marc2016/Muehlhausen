# Proposal

Issue: #382

## Why

In Safari on a Mac the game no longer starts. A helper reads the pictures of the map from a canvas, and Safari gives slightly different numbers there than the files hold. The pictures hold kinds of land, not colours, so a kind turns up that does not exist and building the map stops with an error.

## What Changes

- The pictures of the map are read directly from the files, without a canvas, so every browser gets the same numbers.
- Without the helper the page does the same work itself. The second way through a canvas is gone.
- A tap before the map has arrived waits for the download that is already running.
