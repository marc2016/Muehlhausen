-- The time in the village. Without a start it is the real time in Germany.
alter table setting
    -- What the village looks like; null: as the date says.
    add column season text check (season in ('fruehling', 'sommer', 'herbst', 'winter')),
    -- What the clocks in the village showed at the instant clock_since. Both are milliseconds
    -- since 1970; the first counts as if the village were in UTC.
    add column clock_start bigint,
    add column clock_since bigint,
    -- How long a day in the village lasts, in real minutes.
    add column day_minutes integer not null default 1440 check (day_minutes > 0),
    add check ((clock_start is null) = (clock_since is null)),
    add check (clock_start is not null or day_minutes = 1440);
