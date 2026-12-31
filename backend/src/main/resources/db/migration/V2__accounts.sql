create table account (
    id bigint generated always as identity primary key,
    name text not null,
    -- The name in lower case, so that nobody can take the name of somebody else.
    name_key text not null unique,
    password_hash text not null,
    role text not null default 'player' check (role in ('player', 'moderator', 'admin')),
    blocked boolean not null default false,
    created_at timestamptz not null default now(),
    seen_at timestamptz not null default now()
);

-- Only the hash of what the browser holds, so that the database gives no session away.
create table session (
    token_hash text primary key,
    account_id bigint not null references account on delete cascade,
    expires_at timestamptz not null
);
create index on session (account_id);

create table account_game (
    account_id bigint primary key references account on delete cascade,
    game json not null,
    saved_at timestamptz not null default now()
);

-- One row with what admins set in the game.
create table setting (
    only_row boolean primary key default true check (only_row),
    registration_open boolean not null
);
insert into setting (registration_open) values (true);
