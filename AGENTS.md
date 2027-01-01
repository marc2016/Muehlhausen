# Working on Mühlhausen

Mühlhausen is a 2D pixel game for the browser with the look of Stardew Valley, set in the
village of Unna-Mühlhausen. It can be played online: a frontend with Phaser and a Java
server, shipped as two separate Docker images. The to-do list is kept in
[GitHub Issues](https://github.com/marc2016/Muehlhausen/issues), so that everyone sees
at once who works on what, independent of branches. The way of working is the one of
[Boardcraft](https://github.com/marc2016/Boardcraft).

## The to-do list

Each task is one issue. Its state is shown by labels:

| State       | How it shows                                                  |
| ----------- | ------------------------------------------------------------- |
| Open        | Label `status: open`, nobody assigned                         |
| In progress | Label `status: in progress`, the person assigned              |
| In review   | Label `status: in review`, set when a PR that closes it opens |
| Done        | Issue closed, normally by the pull request                    |

Every issue also has one area label: `area: game`, `area: world`, `area: online` or
`area: release`.
Bugs additionally get `bug`.

### The project board

The workflow [`Issue status`](.github/workflows/issue-status.yml) keeps the Status field
of the GitHub Projects board in step with the labels: Todo, In Progress, In Review and
Done. The labels lead and the board follows, so change the label, not the card; a card
moved by hand goes back on the next change of its issue. New issues are added to the
board on their own. A pull request that says `Closes #<n>` sets `status: in review` while
it is open and not a draft, and sets `status: in progress` again if it is closed without
merging. This works for pull requests from branches of this repository; for one
from a fork, set the labels by hand.

One-time setup by the board's owner:

1. Add an option `In Review` to the board's Status field (next to Todo, In Progress
   and Done).
2. Create a token that may read and write Projects (fine-grained: account permission
   Projects, read and write; classic: scope `project`) and store it as the repository
   secret `PROJECT_TOKEN`.
3. Store the board's address, such as `https://github.com/users/marc2016/projects/1`,
   as the repository variable `PROJECT_URL`.
4. Start the workflow `Issue status` by hand once, to put every issue on the board. The
   run also corrects the labels of older issues: an open issue without a status label
   gets `status: open`, and one that an open pull request closes gets `status: in review`.

Without the secret or the variable the labels are still kept, and each run says what
is missing.

## Rules for agents

Follow these steps for every task that changes the code or the documentation. Skip
them only for questions, reviews and other work that changes nothing.

1. **Look before you start.** Search the open issues for the task:
   `gh api -X GET search/issues -f q='repo:marc2016/Muehlhausen is:issue is:open <words>'`
   or list them with `gh api 'repos/marc2016/Muehlhausen/issues?state=open&per_page=100'`.
2. **If someone already works on it** (label `status: in progress` or `status: in review`), stop and tell the
   user who is assigned and which branch or pull request is linked. Do not work on it
   in parallel unless the user says so.
3. **If no issue exists, create one** with a short English title, a sentence or two on
   what and why, an area label and `status: open`. People filing in the browser use the
   _Task_ or _Bug_ form, which sets `status: open`; they add the area label afterwards.
4. **Mark it as in progress** when you start: replace `status: open` with
   `status: in progress`, assign the user, and comment with the branch you work on.
   The user's GitHub login is the one the session acts as: `gh api user --jq .login`.
   ```bash
   gh api -X DELETE 'repos/marc2016/Muehlhausen/issues/<n>/labels/status:%20open'
   gh api repos/marc2016/Muehlhausen/issues/<n>/labels -f 'labels[]=status: in progress'
   gh api repos/marc2016/Muehlhausen/issues/<n>/assignees -f 'assignees[]=<login>'
   ```
   Work on one branch per issue, made from the latest `main` and named after the issue:
   `<n>-<issue title in kebab case>`, for example `3-walk-through-a-first-map-of-muehlhausen`. Do not use a name
   made up for the session, such as `claude/project-thread-…`; if your environment
   prescribes one, ask the user before you push.
5. **Link the work.** Commit messages and the pull request reference the issue, and the
   pull request says `Closes #<n>`, so that the merge closes it. A commit message is a
   short English summary that ends with the issue, for example
   `Propose a first map of Mühlhausen (#3)`.
6. **If you stop without finishing**, leave a comment with what is done and what is
   missing, and set the label back to `status: open` if nobody continues.
7. **New ideas** that come up along the way become new issues with `status: open`,
   instead of being done on the side.

## Versions

The version counts up from 1.0.0 with every pull request that is merged to `main`. Nobody
writes the number anywhere, so pull requests do not get in each other's way: CI counts it
from the history with [`scripts/version.sh`](scripts/version.sh). A pull request only says
which number it raises, as `Version: <step>` in the line below `Issue: #<n>` of its
`proposal.md`:

| Step    | Raises             | For                                                         |
| ------- | ------------------ | ----------------------------------------------------------- |
| `patch` | 1.4.2 to **1.4.3** | Fixes, and whatever else brings nothing new into the game   |
| `minor` | 1.4.2 to **1.5.0** | New content, such as taxis or carriages, and new functions  |
| `major` | 1.4.2 to **2.0.0** | Very large rebuilds, only when the user says that it is one |

If a pull request archives several changes, the largest step counts, once. Without an
OpenSpec change it is a `patch`. Do not change `scripts/version-base.txt`: that starts the
count again at the version in it.

The game shows the version on its title screen and the admin area on its overview.
`scripts/version.sh origin/main` prints the newest one; `edge` may be a little behind, as CI
builds only the newest of several merges that come in quick succession.

## Notes from the game

Admins leave notes while they walk through the village (button "Notiz"). When the user
says that there are notes, fetch them:

- **From the preview**, an artifact: its database holds them in the collection `notes`.
- **From a server**: `curl -H "Admin-Code: $MUEHLHAUSEN_ADMIN_CODE" <address>/api/notes`,
  if you have been given the code.
- **As text**, if the user pastes them.

`x` and `y` are metres from the top left of the map, as in `frontend/public/map/world.json`.
Admins can also read them out: "Koordinaten" in the admin menu shows them, in the preview from the start.
They are the spot that the admin tapped in the picture, which a red ring marks there. Without
a tap (the note then names a direction, or was written while looking around) they are only
where the character stood or the view was. `picture` holds what the game showed: in the
preview as a data address, from a server as an address to fetch with the same code. Look at
it before you make the issue. Several notes at the very same spot are suspicious: ask.
A note is what the user wants done at that place. Make an issue of each, with its text and
place (several notes on one thing can share one), and delete the note once its issue exists.

The preview is built with
`APP_VERSION="$(../scripts/version.sh origin/main)" npx vite build --base ./` in `frontend/`. For notes, its artifact
declares `{"user": {}, "db": {"rules": [{"path": "", "read": "admin", "write": "admin"}]}}`.
Keep that declaration when you publish a new version.

## Looking at the map together

`frontend/viewer/` is a page with only the map, published as an artifact. The user marks
points there with a cross. Its database holds them in the collection `points` (`n`, `x`, `y`,
`street`, `text`), and in `view/now` what is in view. Write `{x, y, text, at}` with the
current time to `show/now` to show the user a place. Make issues of the points as of notes.

Build it in `frontend/` with `npx vite build -c vite.viewer.config.ts` and then
`node viewer/pictures.mjs`, which paints the map from afar in about a minute. The artifact
declares `{"db": {"rules": [{"path": "", "read": "admin", "write": "admin"}]}}`.

## Issues and OpenSpec

Every task is done as an OpenSpec change in [`openspec/`](openspec/), and every change
belongs to an issue. The issue says who works on what; the change holds the proposal,
the design and the tasks.

| OpenSpec step                    | What happens to the issue                                                                                                |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Before `openspec-propose`        | Find or create the issue (steps 1 to 3 above)                                                                            |
| `openspec-propose`               | Set `status: in progress`, assign the user, comment with a link to the change folder and the branch                      |
| Proposal                         | Names the issue as `Issue: #<n>` and the step of the version as `Version: <step>` in its first ten lines; CI checks both |
| `openspec-apply-change`          | Commits reference `#<n>`                                                                                                 |
| `openspec-archive-change` and PR | The pull request says `Closes #<n>`; the merge closes it                                                                 |

One issue is one change. If a proposal turns out to cover several issues, name all of
them in the proposal and close each in the pull request.

### How the two point to each other

| Direction       | Where                                      | Form                                                   |
| --------------- | ------------------------------------------ | ------------------------------------------------------ |
| Change → issue  | `proposal.md`, within its first ten lines  | `Issue: #<n>`, several as `Issue: #<n>, #<m>`          |
| Issue → change  | Comment on the issue at `openspec-propose` | Link to the change folder on its branch, see below     |
| Issue → archive | Pull request description                   | `Closes #<n>` (or `Fixes`, `Resolves`) for every issue |

The comment at `openspec-propose` links the folder, so that the issue leads to the plan
while the work is still open:

```bash
gh api repos/marc2016/Muehlhausen/issues/<n>/comments -f body='Started as the OpenSpec change [`<name>`](https://github.com/marc2016/Muehlhausen/tree/<branch>/openspec/changes/<name>) on branch `<branch>`.'
```

After the merge, the issue shows the pull request that closed it, and that pull request
holds the archived change under `openspec/changes/archive/`.

### The check

The `OpenSpec` workflow ([`.github/workflows/openspec.yml`](.github/workflows/openspec.yml))
runs [`scripts/check-openspec-issues.sh`](scripts/check-openspec-issues.sh) on every pull
request and every push to `main`, and again when a pull request description is edited. It fails when

- an active change in `openspec/changes/` names no issue in the first ten lines of its
  proposal, or names a number that is not an issue of the repository,
- an active or newly archived change does not say `Version: major`, `minor` or `patch`
  there,
- a pull request archives a change and its description does not close that change's
  issues.

Changes archived before this convention have no issue and are not checked. Run the same
check locally before pushing:

```bash
scripts/check-openspec-issues.sh                      # active changes, issues looked up with gh
scripts/check-openspec-issues.sh --offline            # without looking the issues up
scripts/check-openspec-issues.sh --base origin/main --body-file pr-body.md   # as on a pull request
```
