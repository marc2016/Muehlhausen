# Proposal

Issue: #398

## Why

The website shows a teaser of 15 seconds, which leaves out most of what the game offers. The owner likes the new product video and wants it on the page.

## What Changes

- The product video, a minute and a half with music and a German speaker, takes the place of the teaser.
- The link in the menu and the button at the top lead to it.
- The footer says that its music and voice were made with AI.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `product-website`: the page has a video that is loaded only when someone plays it.

## Impact

- **Changed**: `website/index.html`.
- **New**: `website/video.mp4`, `website/images/video.webp`.
- **Removed**: `website/teaser.mp4`, `website/images/teaser.webp`.
