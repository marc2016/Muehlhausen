-- The figure that a player has built. The game knows what its numbers stand for.
create table avatar (
    account_id bigint primary key references account on delete cascade,
    parts json not null
);
