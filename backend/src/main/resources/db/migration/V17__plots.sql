-- The soil of the fields, in squares of two metres. The games know what the numbers stand for.
create table plot (
    x int not null,
    y int not null,
    soil smallint not null,
    -- The direction of the rows.
    line smallint not null,
    made_at timestamptz not null,
    primary key (x, y)
);
