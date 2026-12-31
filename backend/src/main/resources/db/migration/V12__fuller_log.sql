-- What the entry is about. All from before are what admins and moderators changed.
alter table admin_log add column area text not null default 'admin'
    check (area in ('admin', 'account', 'village', 'server'));
alter table admin_log alter column area drop default;
