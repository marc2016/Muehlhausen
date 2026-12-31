## Context

Finds, errands, marks and fields each know their own state. Other changes that bring tasks are built at the same time.

## Decisions

- **Sources are asked, they do not report.** A source is a function that returns its open tasks; the list asks once a second. What is no longer returned is over. Reporting and withdrawing was the alternative, but then every part would have to notice each way in which a task can end.
- **Chores follow from the time alone**, like trains and the winter service. All players have the same ones without the server. The kinds change at different minutes, so the list is never new all at once.
- **Chores use what players can already do.** Clearing snow in front of a door still brings its cocoa, and the marks of other players count, too.
- **A given-up job does not count as solved.** A task may bring `cancel`; the list then shows "Abbrechen".
- **The button is always on the screen**, although phones otherwise get tiles in the menu, because the owner asked for it below the bag. Texts at the top are narrower, so that they leave the buttons free. Held sideways, the way to the errand hides behind them.

## Risks / Trade-offs

- [Work on fields is only kept until the page is loaded again] → The field is then to be worked on again, and so is the task.
