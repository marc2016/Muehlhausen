-- Counts the changes of a saved game, so that nobody replaces a game they have not seen.
alter table account_game add column version bigint not null default 1;
