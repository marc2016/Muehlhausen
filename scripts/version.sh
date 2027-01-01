#!/usr/bin/env bash
# Prints the version of Mühlhausen that a commit of main is (see "Versions" in AGENTS.md).
#
#   scripts/version.sh [commit]     default: HEAD
#
# The count starts at the commit that last changed scripts/version-base.txt: that
# one is the version in the file. Each commit on main after it, normally the merge of
# a pull request, raises the version by one step: the largest "Version:" (major, minor or
# patch) in the first ten lines of the proposals that it adds to
# openspec/changes/archive/, or patch without one. So no pull request has to write a
# number, and several can be merged at once without a conflict.
#
# On the merge commit that CI checks out for a pull request, it prints the version
# that the pull request would get if it were merged now. It needs the whole history.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

base_file="scripts/version-base.txt"
commit="$(git rev-parse --verify "${1:-HEAD}^{commit}")"
if [ "$(git rev-parse --is-shallow-repository)" = true ]; then
  echo "The version cannot be counted without the whole history: git fetch --unshallow" >&2
  exit 1
fi
start="$(git log -1 --first-parent --format=%H "$commit" -- "$base_file")"
if [ -z "$start" ]; then
  echo "$commit has no $base_file, so it has no version" >&2
  exit 1
fi
version="$(git show "$start:$base_file")"
if ! [[ "$version" =~ ^([0-9]+)\.([0-9]+)\.([0-9]+)$ ]]; then
  echo "$base_file must hold a version such as 1.0.0, not '$version'" >&2
  exit 1
fi
major="${BASH_REMATCH[1]}" minor="${BASH_REMATCH[2]}" patch="${BASH_REMATCH[3]}"

# Prints the step of one commit.
step_of() {
  local step=patch proposal level
  while IFS= read -r proposal; do
    [ -n "$proposal" ] || continue
    level="$(git show "$1:$proposal" | sed -nE '1,10s/^Version: *(major|minor|patch) *\r?$/\1/p')"
    case "$level" in
      *major*) step=major ;;
      *minor*) [ "$step" = major ] || step=minor ;;
    esac
  done < <(git -c core.quotePath=false diff --name-only --no-renames --diff-filter=A "$1^1" "$1" -- \
    ':(glob)openspec/changes/archive/*/proposal.md')
  echo "$step"
}

while IFS= read -r next; do
  [ -n "$next" ] || continue
  case "$(step_of "$next")" in
    major) major=$((major + 1)) minor=0 patch=0 ;;
    minor) minor=$((minor + 1)) patch=0 ;;
    *) patch=$((patch + 1)) ;;
  esac
done < <(git rev-list --first-parent --reverse "$start..$commit")

echo "$major.$minor.$patch"
