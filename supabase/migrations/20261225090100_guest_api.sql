-- სტუმრის ფუნქციები: ერთადერთი გზა, რომლითაც შესვლის გარეშე მონაცემი იკითხება ან იწერება.
-- შეცდომა ბრუნდება კოდით: {"error": "locked"}; ქართულ ტექსტს საიტი და ბოტი წერს.

create function private.today() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'Asia/Tbilisi')::date $$;

create function private.published_wedding(p_slug text) returns public.weddings
language sql stable security definer set search_path = '' as $$
  select * from public.weddings where slug = p_slug and published
$$;

-- RSVP-ის ერთადერთი წესი — საიტისთვისაც და ბოტისთვისაც. აბრუნებს შეცდომის კოდს ან null-ს.
create function private.set_rsvp(p_guest bigint, p_status text, p_count int, p_note text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  g public.guests;
  deadline date;
  max_count int;
begin
  if p_status is null or p_status not in ('yes', 'no', 'maybe') then return 'status'; end if;
  select * into g from public.guests where id = p_guest for update;
  if not found then return 'not_found'; end if;
  if g.rsvp_locked then return 'locked'; end if;
  select rsvp_deadline into deadline from public.weddings where id = g.wedding_id;
  if private.today() > deadline then return 'deadline'; end if;

  max_count := 1 + g.plus_ones;
  if g.source = 'public' then max_count := greatest(max_count, 20); end if;
  update public.guests set
    rsvp = p_status,
    rsvp_count = case when p_status = 'yes' then least(greatest(coalesce(p_count, 1), 1), max_count) else 0 end,
    rsvp_note = coalesce(nullif(left(trim(p_note), 500), ''), rsvp_note),
    rsvp_locked = p_status <> 'maybe',
    responded_at = now(),
    table_id = case when p_status = 'no' then null else table_id end
  where id = g.id;
  return null;
end $$;

-- მოსაწვევი: პერსონალური (token) ან ზოგადი (slug).
create function public.get_invitation(p_slug text default null, p_token text default null, p_password text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g public.guests;
  w public.weddings;
  is_member boolean;
  names text;
begin
  if coalesce(p_token, '') <> '' then
    select * into g from public.guests where token = p_token;
    if found then select * into w from public.weddings where id = g.wedding_id; end if;
  end if;
  if w.id is null and coalesce(p_slug, '') <> '' then
    select * into w from public.weddings where slug = p_slug;
  end if;
  if w.id is null then return jsonb_build_object('state', 'not_found'); end if;

  is_member := exists (select 1 from public.members where wedding_id = w.id and user_id = auth.uid());
  if not w.published and not is_member then return jsonb_build_object('state', 'preparing'); end if;

  names := w.partner1 || ' & ' || w.partner2;
  if w.password is not null and g.id is null and not is_member and p_password is distinct from w.password then
    return jsonb_build_object('state', 'locked', 'names', names, 'wrong', coalesce(p_password, '') <> '');
  end if;

  if g.id is not null and g.opened_at is null and not is_member then
    update public.guests set opened_at = now() where id = g.id;
  end if;

  return jsonb_build_object(
    'state', 'ok',
    'preview', not w.published,
    'w', jsonb_build_object(
      'slug', w.slug, 'partner1', w.partner1, 'partner2', w.partner2, 'date', w.date, 'time', w.time,
      'venue', w.venue, 'city', w.city, 'map_url', w.map_url, 'rsvp_deadline', w.rsvp_deadline,
      'closed', coalesce(private.today() > w.rsvp_deadline, false), 'photos', w.photos_enabled),
    'content', w.content,
    'theme', w.theme,
    'guest', case when g.id is not null then jsonb_build_object(
      'token', g.token, 'name', g.name, 'family', g.family, 'plus_ones', g.plus_ones,
      'rsvp', g.rsvp, 'rsvp_count', g.rsvp_count, 'locked', g.rsvp_locked,
      'table', case when coalesce((w.content ->> 'show_table')::boolean, true)
                    then (select t.name from public.tables t where t.id = g.table_id) end) end,
    'bot', case when g.id is not null and g.tg_chat_id is null
                then (select v from public.settings where k = 'bot_username') end,
    'gallery', coalesce((select jsonb_agg(p.file order by p.id) from public.photos p
                         where p.wedding_id = w.id and p.kind = 'gallery'), '[]'),
    'wishes', coalesce((select jsonb_agg(jsonb_build_object('name', x.name, 'message', x.message) order by x.id desc)
                        from (select * from public.wishes where wedding_id = w.id and not hidden
                              order by id desc limit 100) x), '[]'));
end $$;

create function public.submit_rsvp(
  p_slug text, p_token text, p_name text, p_status text, p_count int default 1, p_note text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  w public.weddings;
  gid bigint;
  who text := left(trim(coalesce(p_name, '')), 120);
  err text;
begin
  w := private.published_wedding(p_slug);
  if w.id is null then return jsonb_build_object('error', 'not_found'); end if;
  if p_status is null or p_status not in ('yes', 'no', 'maybe') then return jsonb_build_object('error', 'status'); end if;

  if coalesce(p_token, '') <> '' then
    select id into gid from public.guests where token = p_token and wedding_id = w.id;
    if gid is null then return jsonb_build_object('error', 'not_found'); end if;
  else
    if char_length(who) < 2 then return jsonb_build_object('error', 'name'); end if;
    if private.today() > w.rsvp_deadline then return jsonb_build_object('error', 'deadline'); end if;
    select id into gid from public.guests
    where wedding_id = w.id and lower(name) = lower(who) order by rsvp_locked, id limit 1;
    if gid is null then
      if (select count(*) from public.guests
          where wedding_id = w.id and source = 'public' and created_at > now() - interval '1 minute') >= 20 then
        return jsonb_build_object('error', 'busy');
      end if;
      insert into public.guests (wedding_id, name, source, plus_ones)
      values (w.id, who, 'public', least(greatest(coalesce(p_count, 1) - 1, 0), 10)) returning id into gid;
    end if;
  end if;

  err := private.set_rsvp(gid, p_status, p_count, p_note);
  if err is not null then return jsonb_build_object('error', err); end if;
  return jsonb_build_object('ok', p_status);
end $$;

create function public.submit_wish(p_slug text, p_name text, p_message text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  w public.weddings;
  who text := left(trim(coalesce(p_name, '')), 80);
  msg text := left(trim(coalesce(p_message, '')), 1000);
begin
  w := private.published_wedding(p_slug);
  if w.id is null then return jsonb_build_object('error', 'not_found'); end if;
  if who = '' or msg = '' then return jsonb_build_object('error', 'empty'); end if;
  if (select count(*) from public.wishes
      where wedding_id = w.id and created_at > now() - interval '1 minute') >= 20 then
    return jsonb_build_object('error', 'busy');
  end if;
  insert into public.wishes (wedding_id, name, message) values (w.id, who, msg);
  return jsonb_build_object('ok', true);
end $$;

create function public.get_couple(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('names', partner1 || ' & ' || partner2) from public.weddings where slug = p_slug and published
$$;

create function public.find_table(p_slug text, p_q text) returns table (name text, tname text)
language sql stable security definer set search_path = '' as $$
  select g.name, t.name
  from public.weddings w
  join public.guests g on g.wedding_id = w.id
  join public.tables t on t.id = g.table_id
  where w.slug = p_slug and w.published and g.rsvp <> 'no' and char_length(trim(p_q)) >= 2
    and strpos(lower(g.name), lower(trim(p_q))) > 0
  order by g.name limit 8
$$;

-- სტუმრების ფოტოები: ატვირთვა ღიაა, სანამ ჩართულია და ქორწილიდან 14 დღე არ გასულა.
create function private.moments_open(w public.weddings) returns boolean
language sql stable set search_path = '' as $$
  select coalesce(w.published and w.photos_enabled and (w.date is null or private.today() <= w.date + 14), false)
$$;

create function private.can_add_moment(p_path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_path ~ '^[a-z0-9-]+/[A-Za-z0-9-]+\.[a-z0-9]+$'
     and exists (select 1 from public.weddings w where w.slug = split_part(p_path, '/', 1) and private.moments_open(w))
$$;

create function public.get_moments(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'names', w.partner1 || ' & ' || w.partner2,
    'open', private.moments_open(w),
    'photos', coalesce((select jsonb_agg(jsonb_build_object('file', p.file, 'mime', p.mime) order by p.id desc)
                        from (select * from public.photos where wedding_id = w.id and kind = 'moment' and approved
                              order by id desc limit 300) p), '[]'))
  from public.weddings w where w.slug = p_slug and w.published
$$;

-- ატვირთული ფაილის რეგისტრაცია; ტიპს Storage-იდან ვიღებთ და არა ბრაუზერიდან.
create function public.add_moment(p_slug text, p_path text, p_uploader text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  w public.weddings;
  mime text;
begin
  w := private.published_wedding(p_slug);
  if w.id is null then return jsonb_build_object('error', 'not_found'); end if;
  if not private.moments_open(w) then return jsonb_build_object('error', 'closed'); end if;
  if split_part(p_path, '/', 1) is distinct from w.slug then return jsonb_build_object('error', 'file'); end if;
  select o.metadata ->> 'mimetype' into mime from storage.objects o where o.bucket_id = 'moments' and o.name = p_path;
  if mime is null then return jsonb_build_object('error', 'file'); end if;
  insert into public.photos (wedding_id, file, mime, kind, uploader, approved)
  values (w.id, p_path, mime, 'moment', nullif(left(trim(p_uploader), 80), ''), w.photos_auto)
  on conflict (file) do nothing;
  return jsonb_build_object('ok', true, 'pending', not w.photos_auto);
end $$;

-- ბოტისთვის (მხოლოდ Edge Function, secret გასაღებით)
create function public.tg_set_rsvp(p_guest bigint, p_status text, p_count int) returns jsonb
language sql security definer set search_path = '' as $$
  select jsonb_build_object('error', private.set_rsvp(p_guest, p_status, p_count, null))
$$;

-- ყოველდღიური შემოწმება, რომ უფასო პროექტი უმოქმედობის გამო არ გაჩერდეს
create function public.ping() returns timestamptz
language sql stable set search_path = '' as $$ select now() $$;

revoke execute on all functions in schema private from public;
grant execute on function private.my_weddings(), private.my_slugs(), private.my_people() to authenticated;
grant execute on function private.can_add_moment(text) to anon, authenticated;

revoke execute on function
  public.get_invitation(text, text, text), public.submit_rsvp(text, text, text, text, int, text),
  public.submit_wish(text, text, text), public.get_couple(text), public.find_table(text, text),
  public.get_moments(text), public.add_moment(text, text, text), public.tg_set_rsvp(bigint, text, int), public.ping()
  from public, anon, authenticated;
grant execute on function
  public.get_invitation(text, text, text), public.submit_rsvp(text, text, text, text, int, text),
  public.submit_wish(text, text, text), public.get_couple(text), public.find_table(text, text),
  public.get_moments(text), public.add_moment(text, text, text), public.ping()
  to anon, authenticated;
grant execute on function public.tg_set_rsvp(bigint, text, int) to service_role;
