# Design

- **An attribute, not an element.** A button names its icon in `data-icon`, and `icons.css` draws it with a mask in the colour of the text. Many buttons change their text while they are shown; an element inside would be lost each time.
- **One style sheet for all pages.** The game, the account page and the admin area load the same file. An icon is a path on the grid of 12 by 12 that the apps of the phone already use.
- **Actions by their label.** The buttons for what can be done at a place come from many parts of the game as a label. `actionIcon` finds the icon for it; a new label gets a hand until it has its own.
- **Without an icon:** names in the chat and in lists, which are text to tap, the colours for figure and tent, and whatever shows a picture already.
