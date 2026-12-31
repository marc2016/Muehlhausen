# Centre icons without text

Issue: #370

## Why

On small screens the buttons for the phone, the bag and the quick buttons show only their icon, and it stood 8 pixels left of the middle.

## What Changes

- An icon that stands alone in a button is in its middle.

## Capabilities

### Modified Capabilities

- `small-screens`: place of icons in buttons without text

## Impact

`frontend/src/style.css` and the browser test for icons.
