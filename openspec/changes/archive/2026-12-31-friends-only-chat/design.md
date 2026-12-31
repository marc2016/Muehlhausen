# Design

## Context

The server passes chat messages on to every connection and stores none. Lists of friends are on the server and one-sided: adding somebody needs no agreement, and the other one does not learn of it.

## Goals / Non-Goals

**Goals:** a message to friends reaches nobody else, and the writer sees whom it reaches.

**Non-Goals:** messages to one person, groups, messages to friends who are away, any storage.

## Decisions

### Friends are friends both ways

With one-sided lists, a stranger could add a player and then write into the tab that the player takes for private, or a player would write to somebody who cannot answer. So the server delivers only between accounts that have each other on their lists. The price is that a player can see whether a friend has added them; without that, they could not understand why a message does not arrive.

### The server decides who reads

It looks the lists up for every message, so taking somebody off the list works at once. It sends the message to the connections of those friends and to all devices of the writer. If no friend is there, it answers `unsaid` with the reason `alone`, and the text stays in the field.

### Messages of their own: `tell` and `told`

A flag on `say` would be ignored by an older server, which would pass the message on to everybody, because frontend and backend are separate images. An unknown type is refused instead. In the same way an older game ignores `told` and does not show it as a message to all.

### Tabs do not share what is typed

Each tab keeps its own unsent text, so nothing that was meant for friends is sent to all after a change of the tab.
