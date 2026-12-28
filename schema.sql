-- Run once in Supabase → SQL Editor.
-- Sign-ups must be OFF (Auth settings). As a second lock, only emails in `members` can see or change anything.

-- Who may use the app. Fill it in the SQL editor; the emails are kept out of this public repo:
--   insert into members (email) values ('you@example.com'), ('partner@example.com');
create table members (email text primary key check (email = lower(email)));
alter table members enable row level security;  -- no policies: only is_member() below can read it

create function is_member() returns boolean
  language sql stable security definer set search_path = ''
  as $$ select exists (select 1 from public.members where email = lower(auth.jwt() ->> 'email')) $$;

create table people (
  id     uuid primary key default auth.uid() references auth.users on delete cascade,
  name   text not null,
  color  text check (color ~ '^#[0-9A-Fa-f]{6}$'),
  avatar text check (avatar like 'data:image/%' and length(avatar) < 200000)  -- small square photo, resized in the browser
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
  book         text check (book is null or (shared and char_length(book) between 1 and 40)),  -- shared tab, e.g. 'Trip to JPN'; null = Everyday
  created_at   timestamptz not null default now()
);
create index on entries (spent_on);

-- Problems reported from inside the app, with up to 3 screenshots shrunk in the browser.
create table issues (
  id          bigint generated always as identity primary key,
  reporter    uuid not null default auth.uid() references people,
  description text not null check (length(description) between 1 and 5000),
  context     jsonb not null default '{}',  -- page, browser, screen size, recent app errors
  screenshots text[] not null default '{}'
    check (cardinality(screenshots) <= 3 and length(array_to_string(screenshots, '')) < 3000000),
  status      text not null default 'open' check (status in ('open', 'fixed')),
  created_at  timestamptz not null default now()
);

alter table people  enable row level security;
alter table entries enable row level security;
alter table issues  enable row level security;

create policy "people: read"      on people for select to authenticated using (is_member());
create policy "people: add me"    on people for insert to authenticated with check (is_member() and id = auth.uid());
create policy "people: rename me" on people for update to authenticated using (is_member() and id = auth.uid());

-- Personal rows: owner only. Shared rows: both people can see, edit, delete.
-- The update check stops anyone turning their partner's shared row into a hidden personal one.
create policy "entries: read"   on entries for select to authenticated using (is_member() and (shared or owner = auth.uid()));
create policy "entries: add"    on entries for insert to authenticated with check (is_member() and owner = auth.uid());
create policy "entries: edit"   on entries for update to authenticated
  using (is_member() and (shared or owner = auth.uid())) with check (is_member() and (shared or owner = auth.uid()));
create policy "entries: delete" on entries for delete to authenticated using (is_member() and (shared or owner = auth.uid()));

-- Both people see every report and can mark it fixed; only the reporter can delete it.
create policy "issues: read"   on issues for select to authenticated using (is_member());
create policy "issues: add"    on issues for insert to authenticated with check (is_member() and reporter = auth.uid());
create policy "issues: status" on issues for update to authenticated using (is_member());
create policy "issues: delete" on issues for delete to authenticated using (is_member() and reporter = auth.uid());

grant select, insert, update on people to authenticated;
grant select, insert, update, delete on entries to authenticated;
grant select, insert, delete on issues to authenticated;
grant update (status) on issues to authenticated;
grant usage on all sequences in schema public to authenticated;
