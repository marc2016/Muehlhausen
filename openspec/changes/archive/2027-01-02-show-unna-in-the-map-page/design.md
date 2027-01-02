# Design

- **Places by hand.** `places.ts` holds a short list in metres. The landmarks in the map's source have no German names to show.
- **The cross lets fingers through.** It has `pointer-events: none`, and a tap on the map within 30 pixels of the middle counts as one on the cross. It stays a button for the keyboard.
- **A new key for the last view.** The old one would open the map in Mühlhausen for those who know the page.
