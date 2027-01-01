# Design

## Decisions

- **The number is counted, not written down.** Several pull requests are merged within minutes. If each changed a version file, each merge would put the others in conflict. `scripts/version.sh` walks along the merges on `main` instead, so the same commit always has the same version, on any machine and without asking GitHub.
- **The step stands in the proposal.** Every task has one, in a folder of its own, so there is nothing to collide with, and it is reviewed and kept with the change. A label on the pull request would only be known to GitHub and could be changed after the merge.
- **A missing step fails the check, but counts as `patch`.** The check keeps it from being forgotten; the count must never stop the images.
- **`scripts/version-base.txt` is where the count starts.** The commit that changes it has the version in it. So 1.0.0 is the merge of this change, and the count can be set anew if ever needed.
- **No git tags for each version.** `update.sh` offers tags as releases, and a tag `v1.2.3` builds images of its own. CI skips builds when merges come in quick succession, so some versions would be offered without an image.
- **The check compares with the first parent of the checked out merge commit**, which is the `main` that the pull request was merged with.
