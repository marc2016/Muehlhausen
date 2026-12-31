# Design

- `onPhone` takes any panel. The choices for cooking, brewing, planting, toys and loading share `dialog` in `camp/panel.ts`, so that one change moves all of them.
- An app may name its `key`. The phone listens for all of them in one place; pressing the key again puts the phone away. The chat keeps its own listener, because Enter also presses buttons.
- When the key for the sound is pressed without the phone, its button says for two seconds what is chosen now.
- Beside the phone at a computer the player can walk. A choice that belongs to a place, such as a fire, therefore closes once they are 32 units away.
- On the title there is no phone, so the figure is built in a window there.
- The phone is as narrow at a computer as on small phones. Styles in it ask for its own size with container queries and not for that of the page.
