# Design

- **Pull request instead of push**: the run of a pull request checks the branch merged with `main`, which is closer to what is published than the branch alone.
- **Runs on `main` still finish, and only the newest waits**: GitHub drops a waiting run when a newer one arrives. That is wanted, because the newest commit contains the older ones. Letting runs overlap could publish an older commit last.
- **Warn, not skip, on `main`**: the figures stay in the log, and the next pull request, which is merged with `main`, fails if the game really has become slow.
