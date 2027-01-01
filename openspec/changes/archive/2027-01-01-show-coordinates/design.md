# Design

- The plate is HTML in the `.hud`, below the mini map; held sideways it stands at the bottom between the halves of the controller, where there is room. The ring is HTML above the canvas, so it is not in the pictures of notes.
- A tap is a press of at most 0.4 seconds that moves at most 10 pixels. Longer ones steer the character or drag the map, and keep doing only that.
- The text and the street are worked out again only when the whole metres change, not in each frame.
- No account means the preview or a game without a server, where only those who may edit are admins. That is the sign for showing the coordinates from the start.
