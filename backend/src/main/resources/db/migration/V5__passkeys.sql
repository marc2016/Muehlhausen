-- The public half of each passkey. The secret half never leaves the player's device.
create table passkey (
    id bigint generated always as identity primary key,
    account_id bigint not null references account on delete cascade,
    credential_id bytea not null unique,
    public_key bytea not null,
    -- Some devices count how often the passkey was used, which gives a copy away.
    sign_count bigint not null,
    name text not null,
    created_at timestamptz not null default now(),
    used_at timestamptz
);
create index on passkey (account_id);
