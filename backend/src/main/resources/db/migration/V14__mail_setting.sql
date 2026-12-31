-- The mail server that an admin set. Without a row, the settings of the machine count.
create table mail_setting (
    only_row boolean primary key default true check (only_row),
    public_url text not null,
    host text not null,
    port integer not null check (port between 1 and 65535),
    tls boolean not null,
    username text not null,
    -- Readable, because the mail server wants to have it.
    password text not null,
    sender text not null
);
