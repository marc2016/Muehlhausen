-- Until then the player may read the chat but not write. What is written is not stored.
alter table account add column muted_until timestamptz;
