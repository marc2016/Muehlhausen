alter table account
    -- New accounts have one; those from before are asked for it.
    add column mail text,
    -- Its owner opened the link sent to it. Only then anything else is sent there.
    add column mail_confirmed boolean not null default false check (mail is not null or not mail_confirmed),
    add column news boolean not null default false,
    -- Stands in the news and does nothing but end them.
    add column news_key text not null unique default replace(gen_random_uuid()::text, '-', '');
-- Whoever only claims an address must not keep its owner from using it.
create unique index account_mail on account (lower(mail)) where mail_confirmed;
create index on account (lower(mail));

-- Links in mails. Only the hash of what stands in the mail.
create table link (
    token_hash text primary key,
    account_id bigint not null references account on delete cascade,
    purpose text not null check (purpose in ('password', 'address')),
    -- The address that the link confirms, which may be another than the present one.
    address text,
    expires_at timestamptz not null,
    check ((purpose = 'address') = (address is not null))
);
create index on link (account_id);

-- What admins write to players.
create table letter (
    id bigint generated always as identity primary key,
    subject text not null,
    text text not null,
    audience text not null check (audience in ('one', 'news', 'all')),
    author_id bigint references account on delete set null,
    created_at timestamptz not null default now()
);

-- The letter for one player. The address is that of the account when it is sent.
create table delivery (
    id bigint generated always as identity primary key,
    letter_id bigint not null references letter on delete cascade,
    account_id bigint not null references account on delete cascade,
    state text not null default 'open' check (state in ('open', 'sent', 'failed')),
    attempts integer not null default 0,
    due_at timestamptz not null default now(),
    sent_at timestamptz,
    error text,
    unique (letter_id, account_id)
);
create index on delivery (due_at) where state = 'open';
create index on delivery (account_id);

-- What admins and moderators changed. Without names, so that a deleted account leaves none.
create table admin_log (
    id bigint generated always as identity primary key,
    at timestamptz not null default now(),
    actor_id bigint references account on delete set null,
    action text not null,
    target_id bigint references account on delete set null,
    detail text
);
create index on admin_log (at);
create index on admin_log (actor_id);
create index on admin_log (target_id);
