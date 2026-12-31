# Show the account menu on the phone

Issue: #282

## Why

The app "Konto" on the phone opened the old panel over the map. The owner wants this menu on the phone, too, and from it a way to the title and to the admin menu while signed in.

## What Changes

- The app "Konto" shows the account on the screen of the phone: the role, signing out, the mail address, the passkeys, the password, the deletion of the account and, for moderators and admins, the way to the admin area.
- The button "Konto" in the bag takes out the phone with this app.
- From there players go back to the title without signing out. Admins also reach the admin menu of the game.
- Whoever is no admin yet can enter the admin code there, without `#admin` at the end of the address, which an app on the home screen cannot have.
- What went wrong is scrolled into view, because the forms are longer than the screen.

## Capabilities

### Modified Capabilities

- `phone`: the account is on its screen
- `accounts`: where the admin code is entered

## Impact

- `frontend/src/account/panel.ts` and a browser test. No change to the server.
