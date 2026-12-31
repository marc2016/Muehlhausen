-- What players have changed in the village: felled trees, holes, plants, cleared snow.
create table mark (
    id bigint generated always as identity primary key,
    account_id bigint not null references account on delete cascade,
    kind text not null,
    -- Which flower or tree was planted. The game knows what the number stands for.
    sort int not null,
    x double precision not null,
    y double precision not null,
    created_at timestamptz not null default now()
);
create index on mark (account_id);
