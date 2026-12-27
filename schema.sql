-- Run once in Supabase → SQL Editor.
-- Sign-ups must be OFF (Auth settings), so "authenticated" means one of the two invited people.

create table people (
  id   uuid primary key default auth.uid() references auth.users on delete cascade,
  name text not null
);

create table entries (
  id           bigint generated always as identity primary key,
  owner        uuid not null default auth.uid() references people,
  shared       boolean not null default false,
  kind         text not null check (kind in ('expense', 'income')),
  amount_cents integer not null check (amount_cents > 0),
  category     text not null,
  description  text not null default '',
  spent_on     date not null,
  paid_by      uuid not null default auth.uid() references people,  -- shared rows: who paid / received
  payer_pct    integer not null default 50 check (payer_pct between 0 and 100),  -- payer's share of it
  created_at   timestamptz not null default now()
);
create index on entries (spent_on);

alter table people  enable row level security;
alter table entries enable row level security;

create policy "people: read"      on people for select to authenticated using (true);
create policy "people: add me"    on people for insert to authenticated with check (id = auth.uid());
create policy "people: rename me" on people for update to authenticated using (id = auth.uid());

-- Personal rows: owner only. Shared rows: both people can see, edit, delete.
-- The update check stops anyone turning their partner's shared row into a hidden personal one.
create policy "entries: read"   on entries for select to authenticated using (shared or owner = auth.uid());
create policy "entries: add"    on entries for insert to authenticated with check (owner = auth.uid());
create policy "entries: edit"   on entries for update to authenticated
  using (shared or owner = auth.uid()) with check (shared or owner = auth.uid());
create policy "entries: delete" on entries for delete to authenticated using (shared or owner = auth.uid());

grant select, insert, update on people to authenticated;
grant select, insert, update, delete on entries to authenticated;
grant usage on all sequences in schema public to authenticated;
