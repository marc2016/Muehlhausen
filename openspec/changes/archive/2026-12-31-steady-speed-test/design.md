# Design

- A CPU profile showed that most of the work was in `covers`: each step of each animal asked every vehicle. `Fleet.sorted` puts the vehicles into squares once per frame, with some room for what moves meanwhile. This replaces `Obstacles.around`, which only helped the search for ways.
- After zooming out, all sprites, vehicles and houses that come into view are drawn once. The same work was shared among more or fewer frames, depending on how busy the machine was, so the mean of the five seconds varied by a factor of two and more. This is now a round of its own that is printed but not checked.
- Other work on the machine makes the game slower, never faster. So a round over the limit is repeated up to two times in the same page, and the best counts. What is slow by itself is slow in each round.
- Since the steady state is much cheaper, its limit can be lower than before.
