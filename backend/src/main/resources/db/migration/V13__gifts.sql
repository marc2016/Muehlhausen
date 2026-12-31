-- All Taler that admins ever gave the player. The game adds them to what the player earned.
alter table account add column gifted bigint not null default 0;
