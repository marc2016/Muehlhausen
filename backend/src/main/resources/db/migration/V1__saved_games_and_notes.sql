-- A game is stored as the browser sent it; the server never looks inside.
create table saved_game (
    code_hash text primary key,
    game json not null,
    saved_at timestamptz not null default now()
);

-- What admins note in the village. The place is in metres from the top left of the map.
create table note (
    id text primary key,
    text text not null,
    x double precision not null,
    y double precision not null,
    street text not null,
    facing text not null,
    at timestamptz not null,
    version text not null
);
