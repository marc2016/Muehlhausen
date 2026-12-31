# Proposal

Issue: #106

## Why

Marc wants passkeys as a further way to sign in. With a passkey players sign in with a finger, their face or the PIN of their device. There is nothing to type, which matters most on a phone, and nothing that a copied page could steal.

## What Changes

- "Mit Passkey anmelden" in the form before the game, without entering a name.
- A section "Passkeys" in the player's own account: add one, see them all, remove one.
- The server keeps the public half of each passkey.

### Assumptions (chosen without asking, easy to change)

- Everybody still registers with a password. A passkey comes in addition, so a lost phone locks nobody out.
- Adding a passkey needs the password, as changing the password does.
- An account has at most ten passkeys.
- A new password does not remove passkeys; the game says so.

## Capabilities

### Modified Capabilities

- `accounts`: signing in with a passkey, and managing passkeys.

## Impact

- **Backend**: new `Passkeys` and `PasskeyController`; migration `V5__passkeys.sql`.
- **Frontend**: new `account/passkey.ts`; changes in `gate.ts` and `panel.ts`.
- **Dependencies**: `com.yubico:webauthn-server-core`.
- **Settings**: none are needed. `MUEHLHAUSEN_PUBLIC_URL` decides the domain when it is set.
