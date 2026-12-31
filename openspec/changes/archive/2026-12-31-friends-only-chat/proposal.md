# Proposal

Issue: #270

## Why

Everybody in the village reads the chat. Friends who play together want to write to each other without all others reading along. The draft of the phone that the owner chose has a second tab "Freunde" for this.

## What Changes

- The chat has two tabs, "Alle" and "Freunde". Each has its own messages, its own count of missed ones and its own unsent text.
- What is written under "Freunde" goes only to friends who are in the village. The tab says who reads along.
- Friends are two players who both have each other in their contacts. If somebody has not added the player yet, the tab says so.
- The rules of the chat hold here, too: plain text, the limit of messages, muting, hiding, and nothing is stored.

### Assumptions (not yet confirmed by the owner)

- Both must have added each other. The list of contacts itself still needs no agreement.
- All friends share one tab. There are no messages to a single person and no groups.
- Whoever is muted cannot write to friends either.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `chat`: messages to friends only.
- `friends`: the list knows whether the other one has added the player, too.

## Impact

- **Backend**: `Village.java`, `Friends.java`; no migration.
- **Frontend**: `chat/`, `friends/`, `online/connection.ts`, `MapScene.ts`, `style.css`.
