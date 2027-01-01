# Design

- **The painter of the game draws near views**, so the page always shows what the game shows. Views from afar would take minutes, so `viewer/pictures.mjs` paints them beforehand, with 2 pixels a metre, in squares of 512 metres.
- **One document per point**, so that the page and Claude do not overwrite each other. `view/now` holds what is in view, written once the map rests. `show/now` is what Claude shows; the page follows it unless it is older than ten minutes.
- **Without the database the page still works**: it says that Claude cannot read along, and the coordinates can be read out.
- **A tap beside the cross brings that spot below it** instead of keeping it, so nothing is kept by accident.
