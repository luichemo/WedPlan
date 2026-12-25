-- WedPlan: ცხრილები, რეგისტრაცია და წვდომის წესები.
-- წესი: წყვილი ცხრილებს RLS-ით კითხულობს; სტუმარი (anon) ცხრილებს საერთოდ ვერ ხედავს
-- და მხოლოდ შემდეგ მიგრაციაში აღწერილ ფუნქციებს იძახებს.

create schema if not exists private;
revoke all on schema private from public;

-- ───────────── ცხრილები ─────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  name text not null,
  created_at timestamptz not null default now()
);

create table public.weddings (
  id bigint generated always as identity primary key,
  slug text not null unique,
  partner1 text not null,
  partner2 text not null,
  date date,
  time text,
  venue text,
  city text,
  map_url text,
  budget_total numeric not null default 0,
  rsvp_deadline date,
  theme jsonb not null default '{}',
  content jsonb not null default '{}',
  published boolean not null default false,
  password text,
  photos_enabled boolean not null default true,
  photos_auto boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.members (
  wedding_id bigint not null references public.weddings (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'partner' check (role in ('owner', 'partner')),
  primary key (wedding_id, user_id)
);
create index members_user_idx on public.members (user_id);

create table public.partner_invites (
  wedding_id bigint not null references public.weddings (id) on delete cascade,
  email text not null check (email = lower(email)),
  primary key (wedding_id, email)
);

create table public.tables (
  id bigint generated always as identity primary key,
  wedding_id bigint not null references public.weddings (id) on delete cascade,
  name text not null,
  capacity int not null default 10 check (capacity > 0),
  shape text not null default 'round',
  unique (id, wedding_id)
);
create index tables_wedding_idx on public.tables (wedding_id);

create table public.guests (
  id bigint generated always as identity primary key,
  wedding_id bigint not null references public.weddings (id) on delete cascade,
  name text not null,
  group_name text,
  side text check (side in ('bride', 'groom', 'both')),
  phone text,
  plus_ones int not null default 0 check (plus_ones between 0 and 50),
  family boolean not null default false,
  rsvp text not null default 'pending' check (rsvp in ('pending', 'yes', 'no', 'maybe')),
  rsvp_count int,
  rsvp_note text,
  rsvp_locked boolean not null default false,
  responded_at timestamptz,
  source text not null default 'list' check (source in ('list', 'public')),
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  table_id bigint,
  opened_at timestamptz,
  tg_chat_id text,
  tg_username text,
  created_at timestamptz not null default now(),
  -- მაგიდა აუცილებლად იმავე ქორწილისაა
  foreign key (table_id, wedding_id) references public.tables (id, wedding_id) on delete set null (table_id)
);
create index guests_wedding_idx on public.guests (wedding_id);
create index guests_table_idx on public.guests (table_id);
create index guests_chat_idx on public.guests (tg_chat_id) where tg_chat_id is not null;

create table public.budget_items (
  id bigint generated always as identity primary key,
  wedding_id bigint not null references public.weddings (id) on delete cascade,
  category text not null,
  title text not null,
  planned numeric not null default 0 check (planned >= 0),
  actual numeric not null default 0 check (actual >= 0),
  paid boolean not null default false,
  note text
);
create index budget_items_wedding_idx on public.budget_items (wedding_id);

create table public.tasks (
  id bigint generated always as identity primary key,
  wedding_id bigint not null references public.weddings (id) on delete cascade,
  title text not null,
  phase text,
  due_date date,
  priority text not null default 'medium' check (priority in ('high', 'medium', 'low')),
  done boolean not null default false
);
create index tasks_wedding_idx on public.tasks (wedding_id);

create table public.wishes (
  id bigint generated always as identity primary key,
  wedding_id bigint not null references public.weddings (id) on delete cascade,
  name text not null,
  message text not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index wishes_wedding_idx on public.wishes (wedding_id, created_at);

-- file = გზა Storage-ში: gallery → bucket "gallery", moment → bucket "moments"
create table public.photos (
  id bigint generated always as identity primary key,
  wedding_id bigint not null references public.weddings (id) on delete cascade,
  file text not null unique,
  mime text not null,
  kind text not null default 'moment' check (kind in ('gallery', 'moment')),
  uploader text,
  approved boolean not null default true,
  created_at timestamptz not null default now()
);
create index photos_wedding_idx on public.photos (wedding_id, kind);

create table public.tg_messages (
  id bigint generated always as identity primary key,
  wedding_id bigint not null references public.weddings (id) on delete cascade,
  text text not null,
  audience text not null,
  with_rsvp boolean not null default false,
  sent int not null default 0,
  failed int not null default 0,
  created_at timestamptz not null default now()
);
create index tg_messages_wedding_idx on public.tg_messages (wedding_id);

-- შიდა პარამეტრები (მაგ. ბოტის სახელი). მხოლოდ Edge Functions წერს.
create table public.settings (k text primary key, v text not null);

-- ───────────── ვინ რომელი ქორწილის წევრია ─────────────

create function private.my_weddings() returns setof bigint
language sql stable security definer set search_path = '' as $$
  select wedding_id from public.members where user_id = (select auth.uid())
$$;

create function private.my_slugs() returns setof text
language sql stable security definer set search_path = '' as $$
  select w.slug from public.weddings w join public.members m on m.wedding_id = w.id
  where m.user_id = (select auth.uid())
$$;

create function private.my_people() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select (select auth.uid())
  union
  select user_id from public.members where wedding_id in (select private.my_weddings())
$$;

-- ───────────── რეგისტრაცია ─────────────
-- პირველი ანგარიში მფლობელისაა. შემდეგ რეგისტრირდება მხოლოდ ის, ვინც დაფიდანაა მოწვეული.

create function private.on_user_created() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('wedplan_registration'));
  if exists (select 1 from public.profiles)
     and not exists (select 1 from public.partner_invites where email = lower(new.email)) then
    raise exception 'registration_closed';
  end if;

  insert into public.profiles (id, email, name)
  values (new.id, lower(new.email),
          coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'name'), 80), ''), split_part(new.email, '@', 1)));

  insert into public.members (wedding_id, user_id, role)
  select wedding_id, new.id, 'partner' from public.partner_invites where email = lower(new.email);
  delete from public.partner_invites where email = lower(new.email);
  return new;
end $$;

create trigger wedplan_on_user_created after insert on auth.users
for each row execute function private.on_user_created();

create function public.can_register(p_email text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.profiles)
      or exists (select 1 from public.partner_invites where email = lower(trim(p_email)))
$$;

-- ───────────── წყვილის ფუნქციები ─────────────

create function public.create_wedding(
  p_slug text, p_partner1 text, p_partner2 text, p_date date, p_time text,
  p_venue text, p_city text, p_budget numeric, p_content jsonb, p_theme jsonb
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  wid bigint;
begin
  if uid is null then return jsonb_build_object('error', 'unauthorized'); end if;
  if coalesce(trim(p_partner1), '') = '' or coalesce(trim(p_partner2), '') = '' then
    return jsonb_build_object('error', 'name');
  end if;
  perform pg_advisory_xact_lock(hashtext('wedplan_registration'));
  -- ეს საიტი ერთ ქორწილს ემსახურება
  if exists (select 1 from public.weddings) then return jsonb_build_object('error', 'exists'); end if;

  insert into public.weddings (slug, partner1, partner2, date, time, venue, city, budget_total, content, theme)
  values (
    coalesce(nullif(left(regexp_replace(lower(p_slug), '[^a-z0-9-]+', '', 'g'), 60), ''), 'wedding')
      || '-' || left(replace(gen_random_uuid()::text, '-', ''), 10),
    trim(p_partner1), trim(p_partner2), p_date, nullif(p_time, ''), nullif(trim(p_venue), ''), nullif(trim(p_city), ''),
    greatest(0, coalesce(p_budget, 0)), coalesce(p_content, '{}'), coalesce(p_theme, '{}'))
  returning id into wid;
  insert into public.members (wedding_id, user_id, role) values (wid, uid, 'owner');
  return jsonb_build_object('ok', true);
end $$;

create function public.invite_partner(p_email text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  wid bigint := (select min(id) from private.my_weddings() as id);
  mail text := lower(trim(p_email));
  uid uuid;
begin
  if wid is null then return jsonb_build_object('error', 'unauthorized'); end if;
  if mail !~ '^\S+@\S+\.\S+$' then return jsonb_build_object('error', 'email'); end if;
  select id into uid from public.profiles where email = mail;
  if uid is not null then
    insert into public.members (wedding_id, user_id, role) values (wid, uid, 'partner') on conflict do nothing;
  else
    insert into public.partner_invites (wedding_id, email) values (wid, mail) on conflict do nothing;
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- მფლობელი თავის ქორწილსაც შლის. ფაილებს Storage-იდან საიტი შლის მანამდე.
create function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'unauthorized'; end if;
  delete from public.weddings w using public.members m
  where m.wedding_id = w.id and m.user_id = uid and m.role = 'owner';
  delete from auth.users where id = uid;
end $$;

-- ───────────── RLS ─────────────

alter table public.profiles enable row level security;
alter table public.weddings enable row level security;
alter table public.members enable row level security;
alter table public.partner_invites enable row level security;
alter table public.tables enable row level security;
alter table public.guests enable row level security;
alter table public.budget_items enable row level security;
alter table public.tasks enable row level security;
alter table public.wishes enable row level security;
alter table public.photos enable row level security;
alter table public.tg_messages enable row level security;
alter table public.settings enable row level security;

create policy "own people" on public.profiles for select to authenticated
  using (id in (select private.my_people()));

create policy "members read" on public.weddings for select to authenticated
  using (id in (select private.my_weddings()));
create policy "members update" on public.weddings for update to authenticated
  using (id in (select private.my_weddings())) with check (id in (select private.my_weddings()));

create policy "members read" on public.members for select to authenticated
  using (wedding_id in (select private.my_weddings()));
create policy "remove partner" on public.members for delete to authenticated
  using (wedding_id in (select private.my_weddings()) and role = 'partner' and user_id <> (select auth.uid()));

create policy "members read" on public.partner_invites for select to authenticated
  using (wedding_id in (select private.my_weddings()));
create policy "members cancel" on public.partner_invites for delete to authenticated
  using (wedding_id in (select private.my_weddings()));

create policy "members all" on public.tables for all to authenticated
  using (wedding_id in (select private.my_weddings())) with check (wedding_id in (select private.my_weddings()));
create policy "members all" on public.guests for all to authenticated
  using (wedding_id in (select private.my_weddings())) with check (wedding_id in (select private.my_weddings()));
create policy "members all" on public.budget_items for all to authenticated
  using (wedding_id in (select private.my_weddings())) with check (wedding_id in (select private.my_weddings()));
create policy "members all" on public.tasks for all to authenticated
  using (wedding_id in (select private.my_weddings())) with check (wedding_id in (select private.my_weddings()));
create policy "members all" on public.wishes for all to authenticated
  using (wedding_id in (select private.my_weddings())) with check (wedding_id in (select private.my_weddings()));
create policy "members all" on public.photos for all to authenticated
  using (wedding_id in (select private.my_weddings())) with check (wedding_id in (select private.my_weddings()));
create policy "members read" on public.tg_messages for select to authenticated
  using (wedding_id in (select private.my_weddings()));

-- ───────────── უფლებები (აშკარად, რომ პროექტის ნაგულისხმევ პარამეტრებზე არ იყოს დამოკიდებული) ─────────────

revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public;

grant usage on schema public to anon, authenticated, service_role;
grant usage on schema private to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant usage on all sequences in schema public to authenticated, service_role;

grant select on public.profiles, public.tg_messages to authenticated;
grant select, update on public.weddings to authenticated;
grant select, delete on public.members, public.partner_invites to authenticated;
grant select, insert, update, delete on
  public.tables, public.guests, public.budget_items, public.tasks, public.wishes, public.photos to authenticated;

grant execute on function private.my_weddings(), private.my_slugs(), private.my_people() to authenticated;
grant execute on function public.can_register(text) to anon, authenticated;
grant execute on function
  public.create_wedding(text, text, text, date, text, text, text, numeric, jsonb, jsonb),
  public.invite_partner(text), public.delete_account() to authenticated;
