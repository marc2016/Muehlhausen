# Keep a list of friends in the phone

Issue: #260

## Why

The owner wants the player to find their friends with the mobile phone. The owner chose the draft of the phone that has an app for this.

## What Changes

- An app "Freunde" lists the player's friends, with their face, how far away they are and what they drive or where they are. Whoever is not in the village says so.
- Below them are the other players in the village, who can be added with one tap. Tapping a friend's name offers to take them off the list.
- A button leads the player to a friend, also while the friend moves on.
- The maps show friends in a colour of their own, the large map with their names. A friend touched there can be the goal, too.
- The server keeps the list for each account and tells which account a player in the village belongs to.

## Capabilities

### New Capabilities

- `friends`: the list, where friends are and how the player gets there

### Modified Capabilities

- `phone`: one more app

## Impact

- Backend: table `friend` (migration V11), `Friends.java`, `FriendController.java`; the message `looks` gains the account.
- Frontend: `frontend/src/friends/`, `others.ts`, the maps and `MapScene.ts`.
- Builds on the phone (#256) and the names above the players (#244).
