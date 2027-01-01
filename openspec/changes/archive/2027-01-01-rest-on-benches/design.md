# Design

## Decisions

- **The pose says what somebody does.** Messages already carry a number for what a player does at a camp, and the server passes on any below 100. Reading, sleeping without a book and sleeping over one are 20, 21 and 22. Old pages show somebody who only sits.
- **Each page times the pictures itself.** It remembers for every seat when the pose began, so taking out the book is seen by all without more messages.
- **The head sinks in the finished picture.** So it works with every haircut, hat and beard. Everything is drawn once for each look and then kept.

## Risks / Trade-offs

- [Whoever comes by sees a reader take out the book again] → It lasts half a second.
