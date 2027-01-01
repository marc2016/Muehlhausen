-- With this key the server proves to the push services that a notification is from it. Made at the first start.
create table push_key (
    only_row boolean primary key default true check (only_row),
    public_key bytea not null,
    private_key bytea not null
);

-- Browsers that get notifications while the game is closed. Whoever signs out, or has to sign in again, gets none.
create table push_device (
    session_hash text primary key references session on delete cascade,
    endpoint text not null unique,
    public_key bytea not null,
    secret bytea not null,
    arrivals boolean not null,
    messages boolean not null
);
