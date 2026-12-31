-- Whom a player has put on their list of friends. The other one need not agree.
create table friend (
    account_id bigint not null references account on delete cascade,
    friend_id bigint not null references account on delete cascade,
    primary key (account_id, friend_id)
);
create index on friend (friend_id);
