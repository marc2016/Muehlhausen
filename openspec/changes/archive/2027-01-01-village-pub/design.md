# Design

- `Pub` describes one storey: size, furniture, seats, lanes, and where one can walk. `Evening` runs it, as `Taproom` does for the brewery, and shares the `Cellar` with it for the other players.
- The server knows one place inside a building. Somebody in the cellar sends their place shifted by 1000 units, so that the server needs no change and the storeys stay apart.
- Whoever is inside is at the door on the map. Players see only those whose door is next to theirs, so that the brewery and the pub do not mix.
- `Bowling` simulates the ball and the pins as round bodies in fixed small steps. It knows nothing of pictures and is tested alone.
- Guests follow from the date and the seat, so nothing is stored or sent.
