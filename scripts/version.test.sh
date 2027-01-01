#!/usr/bin/env bash
# Tests version.sh in a repository made for it, with pull requests merged as on GitHub.
set -euo pipefail
script="$(cd "$(dirname "$0")" && pwd)/version.sh"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
failures=0

check() {
  if [ "$2" = "$3" ]; then echo "ok   $1"
  else echo "FAIL $1: expected '$2', got '$3'"; failures=$((failures + 1)); fi
}

export GIT_AUTHOR_NAME=Test GIT_AUTHOR_EMAIL=test@example.org
export GIT_COMMITTER_NAME=Test GIT_COMMITTER_EMAIL=test@example.org
git init --quiet --initial-branch main "$work/repo"
cd "$work/repo"
git config commit.gpgsign false

# commit <file> <text>
commit() {
  mkdir -p "$(dirname "$1")"
  printf '%b\n' "$2" >"$1"
  git add --all
  git commit --quiet --message "$1"
}
# branch <name> [step]...: a branch from main with one archived change for each step.
branch() {
  local name="$1" step
  shift
  git checkout --quiet -b "$name" main
  commit "$name.txt" "$name"
  for step in "$@"; do
    commit "openspec/changes/archive/2027-01-01-$name-$step/proposal.md" "# Proposal\n\nIssue: #1\nVersion: $step"
  done
}
merge() {
  git checkout --quiet main
  git merge --quiet --no-ff --message "Merge $1" "$1"
}
version() { "$script" "$@" 2>&1 || true; }

commit openspec/changes/archive/2026-12-31-old/proposal.md '# Proposal\n\nVersion: major'
check "no version before the count starts" "1" "$(version | grep -c 'has no version')"
git checkout --quiet -b start
commit other.txt 'before'
commit scripts/version-base.txt 1.0.0
commit other.txt 'after'
merge start
check "the merge that brings the start is the start" "1.0.0" "$(version)"

branch fix patch
branch tool
branch taxi minor
merge fix
check "a fix raises the last number" "1.0.1" "$(version)"
merge tool
check "a merge without a change is a fix" "1.0.2" "$(version)"
merge taxi
check "new content raises the middle number" "1.1.0" "$(version)"

branch both patch minor
commit both.txt 'more commits count as one'
git merge --quiet --no-edit main
merge both
check "the largest step of a pull request counts, once" "1.2.0" "$(version)"

branch later minor
branch sooner patch
merge sooner
git checkout --quiet later
git merge --quiet --no-edit main
merge later
check "main merged into a branch does not count" "1.3.0" "$(version)"

git checkout --quiet -b text main
commit openspec/changes/archive/2027-01-01-text/proposal.md '# Proposal\n\nIssue: #1\n\nVersion: of the map\n\n\n\n\n\n\nVersion: major'
merge text
check "only a step in the first ten lines counts" "1.3.1" "$(version)"

git checkout --quiet -b move main
mkdir -p openspec/changes/plan
commit openspec/changes/plan/proposal.md '# Proposal\n\nVersion: major'
merge move
check "an open change counts as a fix" "1.3.2" "$(version)"
git checkout --quiet -b archive main
git mv openspec/changes/plan openspec/changes/archive/2027-01-02-plan
git commit --quiet --message archive
merge archive
check "a rebuild raises the first number when it is archived" "2.0.0" "$(version)"

check "an older commit keeps its version" "1.3.2" "$(version main^1)"
commit scripts/version-base.txt 3.0.0
check "the count can be started again" "3.0.0" "$(version)"
git clone --quiet --depth 1 "file://$work/repo" "$work/shallow"
check "a shallow clone is refused" "1" "$(cd "$work/shallow" && version | grep -c 'whole history')"

[ "$failures" -eq 0 ] || { echo "$failures failed"; exit 1; }
