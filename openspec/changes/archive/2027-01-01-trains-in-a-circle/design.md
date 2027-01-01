# Design

- **By the clock alone.** A train that changes its way when a player gets in would be elsewhere for every player. Instead every train that opens its doors goes round a loop within one period of the timetable (240 s), and only trains that do not stop leave the map.
- **Two tracks.** One loop for both directions needs two tracks. The old track in the north and east is the outer one, used anticlockwise; the new one lies 4.1 m inside. The west of the small loop stays a single track.
- **Both parts of the map.** `lay` and `lay_west` draw the same straight leg of the link across the seam, and `join.py` sews them together. `ways` then puts the loops together from the finished rails.
- **Starting times** were searched by computer: wherever tracks meet or cross, more than half a minute lies between two trains, and the two trains from Mühlhausen to Mühlhausen Nord leave about half a period apart. A test checks both.
- **Smoke** follows from the place of the train too: each cloud stays where the chimney was.
