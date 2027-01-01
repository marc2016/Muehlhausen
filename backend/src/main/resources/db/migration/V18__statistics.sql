-- Sums for the charts in the admin area. Nothing here says who played. Days and hours are those in Germany.
create table stat_day (
    day date primary key,
    -- How many different ones came, and how many were there at once at most.
    players int not null,
    peak int not null
);
create table stat_hour (
    day date not null,
    hour smallint not null,
    seconds bigint not null,
    primary key (day, hour)
);
-- The visits that began on a day, by length: under 5, 15, 30, 60, 120 minutes, and longer.
create table stat_length (
    day date not null,
    length smallint not null,
    visits int not null,
    primary key (day, length)
);
-- The time at the wheel by kind of vehicle.
create table stat_ride (
    day date not null,
    kind text not null,
    seconds bigint not null,
    primary key (day, kind)
);

-- What the log still knows of the visits before.
create temporary table past on commit drop as
select actor_id, at at time zone 'Europe/Berlin' as start, coalesce(detail, '0')::int as minutes
from admin_log where area = 'village' and action = 'visit';

insert into stat_length
select start::date, width_bucket(minutes, array[5, 15, 30, 60, 120]), count(*) from past group by 1, 2;

insert into stat_hour
select minute::date, extract(hour from minute), count(*) * 60
from past, generate_series(start, start + (minutes - 1) * interval '1 minute', interval '1 minute') minute
group by 1, 2;

insert into stat_day
select day, sum(players) filter (where kind = 'day'), max(players) filter (where kind = 'minute')
from (
    select 'day' as kind, minute::date as day, count(distinct actor_id) as players
    from past, generate_series(start, start + minutes * interval '1 minute', interval '1 minute') minute group by 2
    union all
    select 'minute', date_trunc('minute', minute)::date, count(distinct actor_id)
    from past, generate_series(start, start + minutes * interval '1 minute', interval '1 minute') minute
    group by date_trunc('minute', minute)
) counted group by day;
