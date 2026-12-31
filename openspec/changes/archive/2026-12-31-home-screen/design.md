# Design

## Decisions

- **`display: fullscreen`.** Android then hides its status bar, too. iPhones do not know it and fall back to `standalone`; there `black-translucent` lets the picture reach under the status bar.
- **`viewport-fit=cover` only when opened from the home screen.** A short script in the head adds it. In Safari and Chrome the page would otherwise reach under the notch, too, which would change how it looks there. Without it all safe-area insets are zero.
- **Variables for the free part of the screen.** `--safe-*`, `--wide`, `--high`, `--centre` and `--middle` replace `100vw`, `100dvh` and `50%` in the style sheet. New displays should use them.
- **An icon of its own for iPhones.** They round the corners themselves and show transparent ones black, so `icon-apple.png` has no frame. The icons are drawn by the same code as the logo.
- **The place of the sign-in window** comes from the title, as decided for #123. Only its style, lost in a merge, is back.

## Risks / Trade-offs

- [Checked with emulated insets in Chromium, not on a real iPhone] -> A real one has to show the sign-in and the edges once. The session cookie lasts beyond closing the app, but the app may ask to sign in once, because its cookies are separate from Safari's.
