-- The weather in the village. Without a kind it changes by itself.
alter table setting
    add column weather text check (weather in ('sonne', 'wolken', 'niesel', 'regen', 'gewitter', 'schnee')),
    -- Until when it stays, in milliseconds since 1970; null: until an admin changes it.
    add column weather_until bigint,
    add check (weather is not null or weather_until is null);
