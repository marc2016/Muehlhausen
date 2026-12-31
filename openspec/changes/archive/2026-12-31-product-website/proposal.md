# Proposal

Issue: #225

## Why

Whoever hears of the game finds only a repository. A page of its own shows what the game looks like and what one can do in it, also to people who have never used GitHub.

## What Changes

- A page in German in `website/`: the village in every season, the teaser, vehicles, map, rooms, people, controls and the installation.
- A workflow publishes `website/` on GitHub Pages from `main`.
- The README links the page.

The page goes online with the merge, so the pull request is merged only after the owner has agreed to the draft.

## Capabilities

### New Capabilities

- `product-website`: what the page shows, on which screens, and how it gets online.

### Modified Capabilities

None.

## Impact

- **New**: `website/`, `.github/workflows/pages.yml`.
- **Documentation**: `README.md`.
- **Repository settings**: Pages with the source GitHub Actions, already set by the owner.
