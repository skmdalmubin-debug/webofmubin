-- 1. hidden-room placement + three new sections (they start inside the Hidden Room)
alter table public.sections add column in_hidden boolean not null default false;
insert into public.sections(key,label,blurb,sort_order,visible,in_hidden) values
 ('collection','Collection','Perfumes, watches, coins, banknotes and more.',11,true,true),
 ('favourites','My Favourites','A small museum of the things I love.',12,true,true),
 ('timeline','Timeline','Year by year, photo by photo.',13,true,true);

-- 2. new content tables
create table public.collection_categories(
  id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique,
  description text, cover_url text, sort_order int not null default 0, created_at timestamptz not null default now());
create table public.collection_items(
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.collection_categories(id) on delete cascade,
  name text not null, slug text not null unique, brand text, year text, description text, cover_url text,
  images jsonb not null default '[]', details jsonb not null default '[]',
  published boolean not null default true, sort_order int not null default 0, created_at timestamptz not null default now());
create table public.favourite_categories(
  id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique,
  kind text not null default 'generic' check (kind in ('music','books','movies','food','games','generic')),
  description text, sort_order int not null default 0, created_at timestamptz not null default now());
create table public.favourite_items(
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.favourite_categories(id) on delete cascade,
  title text not null, subtitle text, year text,
  rating numeric(2,1) check (rating is null or (rating >= 0 and rating <= 5 and rating * 2 = floor(rating * 2))),
  image_url text, link_url text, notes text,
  published boolean not null default true, sort_order int not null default 0, created_at timestamptz not null default now());
create table public.timeline_entries(
  id uuid primary key default gen_random_uuid(), year int not null check (year between 1900 and 2200),
  title text, note text, image_url text, sort_order int not null default 0,
  published boolean not null default true, created_at timestamptz not null default now());
create index on public.collection_items(category_id);
create index on public.favourite_items(category_id);
create index on public.timeline_entries(year, sort_order);

-- 3. moderators (owner-controlled, at most 50)
create table public.moderators(
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null, phone text, email text, address text, reference_link text,
  status text not null default 'active' check (status in ('active','paused')),
  permissions jsonb not null default '{}', expires_at timestamptz,
  created_at timestamptz not null default now(), invited_by uuid);
create table public.moderator_invites(
  id uuid primary key default gen_random_uuid(), label text, token_hash text not null unique,
  permissions jsonb not null default '{}', access_days int check (access_days is null or access_days between 1 and 3650),
  expires_at timestamptz not null, used_by uuid, used_at timestamptz,
  created_at timestamptz not null default now(), created_by uuid);
alter table public.moderators enable row level security;
alter table public.moderator_invites enable row level security;
create policy "owner all" on public.moderators for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "owner all" on public.moderator_invites for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

-- staff helpers: permission per section is 'edit' (create + change) or 'full' (also delete)
create function private.my_perm(sec text) returns text language sql stable security definer set search_path = '' as $$
  select case when private.is_admin() then 'full'
    else (select m.permissions ->> sec from public.moderators m
          where m.user_id = (select auth.uid()) and m.status = 'active' and (m.expires_at is null or m.expires_at > now())) end
$$;
create function private.can(sec text, lvl text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(case lvl when 'edit' then private.my_perm(sec) in ('edit','full') when 'full' then private.my_perm(sec) = 'full' else false end, false)
$$;
create function private.is_staff() returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_admin() or exists (select 1 from public.moderators m where m.user_id = (select auth.uid()) and m.status = 'active' and (m.expires_at is null or m.expires_at > now()))
$$;
revoke execute on function private.my_perm(text), private.can(text,text), private.is_staff() from public, anon;
grant execute on function private.my_perm(text), private.can(text,text), private.is_staff() to authenticated;

-- 4. row-level security: staff policies per section, public policies hide hidden-room sections
alter table public.collection_categories enable row level security;
alter table public.collection_items enable row level security;
alter table public.favourite_categories enable row level security;
alter table public.favourite_items enable row level security;
alter table public.timeline_entries enable row level security;
grant select on public.collection_categories, public.collection_items, public.favourite_categories, public.favourite_items, public.timeline_entries to anon;
grant select, insert, update, delete on public.collection_categories, public.collection_items, public.favourite_categories, public.favourite_items, public.timeline_entries, public.moderators, public.moderator_invites to authenticated;

do $$ declare r record; begin
  for r in select * from (values
    ('profile','about'),('travel_places','travel'),('travel_photos','travel'),('achievements','achievements'),('memories','memories'),
    ('journal_posts','journal'),('companies','companies'),('time_capsules','capsule'),('time_capsule_contents','capsule'),
    ('hidden_items','hidden'),('guestbook_entries','guestbook'),('messages','contact'),
    ('collection_categories','collection'),('collection_items','collection'),('favourite_categories','favourites'),
    ('favourite_items','favourites'),('timeline_entries','timeline')) v(t,s) loop
    execute format('drop policy if exists "owner all" on public.%I', r.t);
    execute format('create policy "staff read" on public.%I for select to authenticated using ((select private.can(%L, ''edit'')))', r.t, r.s);
    execute format('create policy "staff insert" on public.%I for insert to authenticated with check ((select private.can(%L, ''edit'')))', r.t, r.s);
    execute format('create policy "staff update" on public.%I for update to authenticated using ((select private.can(%L, ''edit''))) with check ((select private.can(%L, ''edit'')))', r.t, r.s, r.s);
    execute format('create policy "staff delete" on public.%I for delete to authenticated using ((select private.can(%L, ''full'')))', r.t, r.s);
  end loop;
  for r in select * from (values ('travel_places','travel'),('achievements','achievements'),('memories','memories'),('journal_posts','journal'),
      ('companies','companies'),('time_capsules','capsule'),('collection_items','collection'),('favourite_items','favourites'),('timeline_entries','timeline')) v(t,s) loop
    execute format('drop policy if exists "public read published" on public.%I', r.t);
    execute format('create policy "public read published" on public.%I for select to anon, authenticated using (published and exists (select 1 from public.sections s where s.key = %L and s.visible and not s.in_hidden))', r.t, r.s);
  end loop;
  for r in select * from (values ('collection_categories','collection'),('favourite_categories','favourites')) v(t,s) loop
    execute format('create policy "public read" on public.%I for select to anon, authenticated using (exists (select 1 from public.sections s where s.key = %L and s.visible and not s.in_hidden))', r.t, r.s);
  end loop;
end $$;
drop policy "read approved" on public.guestbook_entries;
drop policy "anyone can sign" on public.guestbook_entries;
create policy "read approved" on public.guestbook_entries for select to anon, authenticated
  using (status = 'approved' and exists (select 1 from public.sections s where s.key = 'guestbook' and s.visible and not s.in_hidden));
create policy "anyone can sign" on public.guestbook_entries for insert to anon, authenticated
  with check (status = 'pending' and exists (select 1 from public.sections s where s.key = 'guestbook' and s.visible and not s.in_hidden));
drop policy "anyone can send" on public.messages;
create policy "anyone can send" on public.messages for insert to anon, authenticated
  with check (is_read = false and exists (select 1 from public.sections s where s.key = 'contact' and s.visible and not s.in_hidden));
drop policy if exists "public read" on public.profile;
create policy "public read" on public.profile for select to anon, authenticated using (true);

-- uploads: any active staff member may upload; only the owner may delete files
drop policy "owner uploads" on storage.objects; drop policy "owner reads" on storage.objects;
drop policy "owner updates" on storage.objects;
create policy "staff uploads" on storage.objects for insert to authenticated with check (bucket_id = 'media' and (select private.is_staff()));
create policy "staff reads" on storage.objects for select to authenticated using (bucket_id = 'media' and (select private.is_staff()));
create policy "staff updates" on storage.objects for update to authenticated using (bucket_id = 'media' and (select private.is_staff())) with check (bucket_id = 'media' and (select private.is_staff()));

-- 5. moderator access functions
create function public.my_access() returns jsonb language sql stable security definer set search_path = '' as $$
  select case when private.is_admin() then jsonb_build_object('role','owner')
    else (select jsonb_build_object('role','moderator','name',m.name,'permissions',m.permissions,'expires_at',m.expires_at)
          from public.moderators m where m.user_id = (select auth.uid()) and m.status = 'active' and (m.expires_at is null or m.expires_at > now())) end
$$;
create function public.create_invite(p_label text, p_permissions jsonb, p_valid_days int, p_access_days int) returns text language plpgsql security definer set search_path = '' as $$
declare tok text;
begin
  if not private.is_admin() then raise exception 'forbidden'; end if;
  if p_valid_days is null or p_valid_days < 1 or p_valid_days > 60 then p_valid_days := 7; end if;
  tok := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.moderator_invites(label, token_hash, permissions, access_days, expires_at, created_by)
  values (left(coalesce(p_label,''), 80), encode(extensions.digest(tok, 'sha256'), 'hex'), coalesce(p_permissions, '{}'), p_access_days, now() + make_interval(days => p_valid_days), (select auth.uid()));
  return tok;
end $$;
create function public.claim_invite(p_token text, p_name text, p_phone text, p_address text, p_ref text) returns void language plpgsql security definer set search_path = '' as $$
declare inv public.moderator_invites; uid uuid := (select auth.uid()); n int;
begin
  if uid is null then raise exception 'sign_in_first'; end if;
  if coalesce(btrim(p_name), '') = '' then raise exception 'name_required'; end if;
  if exists (select 1 from private.admins where user_id = uid) then raise exception 'owner_cannot_be_moderator'; end if;
  if exists (select 1 from public.moderators where user_id = uid) then raise exception 'already_a_moderator'; end if;
  select * into inv from public.moderator_invites where token_hash = encode(extensions.digest(coalesce(p_token,''), 'sha256'), 'hex') and used_at is null and expires_at > now() for update;
  if not found then raise exception 'invalid_or_expired_invite'; end if;
  select count(*) into n from public.moderators; if n >= 50 then raise exception 'moderator_limit_reached'; end if;
  insert into public.moderators(user_id, name, phone, email, address, reference_link, permissions, expires_at, invited_by)
  values (uid, left(btrim(p_name), 100), left(p_phone, 40), (select email from auth.users where id = uid), left(p_address, 300), left(p_ref, 300), inv.permissions,
          case when inv.access_days is null then null else now() + make_interval(days => inv.access_days) end, inv.created_by);
  update public.moderator_invites set used_by = uid, used_at = now() where id = inv.id;
end $$;
create function public.set_moderator(p_user uuid, p_status text, p_permissions jsonb, p_expires timestamptz) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'forbidden'; end if;
  if p_status not in ('active','paused') then raise exception 'bad status'; end if;
  update public.moderators set status = p_status, permissions = coalesce(p_permissions, permissions), expires_at = p_expires where user_id = p_user;
end $$;
create function public.remove_moderator(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'forbidden'; end if;
  if exists (select 1 from private.admins where user_id = p_user) then raise exception 'cannot remove the owner'; end if;
  delete from auth.users where id = p_user;
end $$;
revoke execute on function public.my_access(), public.create_invite(text,jsonb,int,int), public.claim_invite(text,text,text,text,text), public.set_moderator(uuid,text,jsonb,timestamptz), public.remove_moderator(uuid) from public, anon;
grant execute on function public.my_access(), public.create_invite(text,jsonb,int,int), public.claim_invite(text,text,text,text,text), public.set_moderator(uuid,text,jsonb,timestamptz), public.remove_moderator(uuid) to authenticated;

-- 6. hidden room: now also unlocks the sections placed inside it
create or replace function public.hidden_room_unlock(pw text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare h text; fails int; tbls jsonb := '{}'::jsonb; part jsonb; r record; items jsonb;
begin
  if not exists (select 1 from public.sections where key = 'hidden' and visible) then return null; end if;
  select count(*) into fails from private.hidden_attempts where at > now() - interval '15 minutes' and not ok;
  if fails >= 10 then raise exception 'too_many_attempts'; end if;
  select pw_hash into h from private.hidden_room where id = 1;
  if h is null or pw is null or extensions.crypt(pw, h) is distinct from h then
    insert into private.hidden_attempts(ok) values (false);
    return null;
  end if;
  select coalesce(jsonb_agg(to_jsonb(i) order by i.sort_order, i.created_at), '[]'::jsonb) into items from public.hidden_items i;
  for r in select * from (values
    ('travel','travel_places','t.published','t.sort_order, t.visited_on desc'),
    ('travel','travel_photos','exists (select 1 from public.travel_places p where p.id = t.place_id and p.published)','t.sort_order'),
    ('achievements','achievements','t.published','t.sort_order, t.achieved_on desc nulls last'),
    ('memories','memories','t.published','t.sort_order, t.memory_date desc nulls last'),
    ('journal','journal_posts','t.published','t.published_at desc'),
    ('companies','companies','t.published','t.priority desc, t.sort_order'),
    ('capsule','time_capsules','t.published','t.opens_at'),
    ('collection','collection_categories','true','t.sort_order'),
    ('collection','collection_items','t.published','t.sort_order'),
    ('favourites','favourite_categories','true','t.sort_order'),
    ('favourites','favourite_items','t.published','t.sort_order'),
    ('timeline','timeline_entries','t.published','t.year, t.sort_order')) v(sec, tbl, flt, ord) loop
    if exists (select 1 from public.sections s where s.key = r.sec and s.visible and s.in_hidden) then
      execute format('select coalesce(jsonb_agg(to_jsonb(t) order by %s), ''[]''::jsonb) from public.%I t where %s', r.ord, r.tbl, r.flt) into part;
      tbls := tbls || jsonb_build_object(r.tbl, part);
    end if;
  end loop;
  if tbls ? 'time_capsules' then
    tbls := tbls || jsonb_build_object('time_capsule_contents', coalesce((select jsonb_agg(to_jsonb(c)) from public.time_capsule_contents c join public.time_capsules k on k.id = c.capsule_id where k.published and k.opens_at <= now()), '[]'::jsonb));
  end if;
  return jsonb_build_object('items', items, 'tables', tbls);
end $$;

insert into public.site_settings(key, value) values ('timeline', '{"seconds_per_photo":6}'), ('hiddenroom', '{"door":"vault"}') on conflict (key) do nothing;
