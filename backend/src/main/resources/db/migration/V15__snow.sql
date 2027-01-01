-- Whether snow lies in the village in winter; null: it comes and goes by itself.
alter table setting
    add column snow text check (snow in ('liegt', 'taut', 'keiner'));
