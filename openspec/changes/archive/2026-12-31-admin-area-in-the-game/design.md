# Design

The page `/admin/` is shown in a frame, so that it stays one page with one stylesheet and the game keeps its own. Both have the same origin, so the game can listen in the frame for Escape and for links to the game, which would load the game again inside of it.

A reverse proxy that forbids all frames would leave the frame empty. The button for a tab of its own is the way out.
