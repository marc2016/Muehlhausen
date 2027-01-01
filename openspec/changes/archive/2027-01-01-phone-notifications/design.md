## Decisions

- **One place for all topics.** Each part of the game calls `news.add` with an id, a topic, a text and its buttons. The list of topics is also the list of choices in the options, so a new topic needs one line.
- **Ids have parts** such as `chat:all:12:3:`. By their beginning a part of the game marks notifications as seen when its app is opened, or withdraws them: when somebody is muted, a task is over or a called vehicle is taken.
- **One at a time, for eight seconds.** The newest takes the place of the one before, which stays in the list. The draft without buttons had five seconds, but whoever wants to press a button has to read first. While it is covered or pointed at, the time stands still.
- **Tasks only count at first.** Many come up by themselves, so showing each would disturb. What was open at the start is not told of.
- **A friend has come** if they were away for two minutes. A lost connection, theirs or the player's own, is none.
- **Nothing is stored** but the choices, as the chat promises.

## Risks / Trade-offs

- [On small phones it covers the mini map for some seconds] → It never covers the player or the controller.
