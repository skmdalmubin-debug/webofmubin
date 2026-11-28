create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- owner / admin identity
create table private.admins(user_id uuid primary key references auth.users(id) on delete cascade);
create function private.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists(select 1 from private.admins where user_id = (select auth.uid())) $$;
revoke execute on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

-- the confirmed owner email becomes admin automatically (change the email to yours)
create function private.claim_owner() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if lower(new.email) = 'skmdalmubin@gmail.com' and new.email_confirmed_at is not null then
    insert into private.admins(user_id) values (new.id) on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function private.claim_owner() from public, anon, authenticated;
create trigger on_auth_user_owner after insert or update of email_confirmed_at on auth.users
  for each row execute function private.claim_owner();

-- singletons
create table public.profile(
  id int primary key default 1 check (id = 1),
  name text not null default 'Al Mubin', tagline text, headline text, bio text, photo_url text,
  facts jsonb not null default '[]', email text, updated_at timestamptz not null default now());
create table public.site_settings(
  key text primary key, value jsonb not null default '{}', updated_at timestamptz not null default now());

-- content
create table public.travel_places(
  id uuid primary key default gen_random_uuid(), title text not null, country text,
  lat double precision check (lat between -90 and 90), lng double precision check (lng between -180 and 180),
  visited_on date, description text, cover_url text, published boolean not null default true,
  sort_order int not null default 0, created_at timestamptz not null default now());
create table public.achievements(
  id uuid primary key default gen_random_uuid(), title text not null, description text, achieved_on date,
  image_url text, published boolean not null default true, sort_order int not null default 0,
  created_at timestamptz not null default now());
create table public.memories(
  id uuid primary key default gen_random_uuid(), title text not null, description text, memory_date date,
  image_url text, published boolean not null default true, sort_order int not null default 0,
  created_at timestamptz not null default now());
create table public.journal_posts(
  id uuid primary key default gen_random_uuid(), title text not null, slug text not null unique,
  excerpt text, body text, cover_url text, published_at timestamptz not null default now(),
  published boolean not null default false, created_at timestamptz not null default now());
create table public.companies(
  id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique, logo_url text,
  description text, priority int not null default 0,
  status text not null default 'active' check (status in ('idea','building','active','paused','exited')),
  website_url text, profile text, published boolean not null default true, sort_order int not null default 0,
  created_at timestamptz not null default now());

-- time capsules: teaser is public, content unlocks by date (enforced by RLS)
create table public.time_capsules(
  id uuid primary key default gen_random_uuid(), title text not null, opens_at timestamptz not null,
  published boolean not null default true, created_at timestamptz not null default now());
create table public.time_capsule_contents(
  capsule_id uuid primary key references public.time_capsules(id) on delete cascade,
  message text, attachments jsonb not null default '[]');

-- visitor input
create table public.guestbook_entries(
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 60),
  location text check (length(location) <= 60),
  message text not null check (length(btrim(message)) between 1 and 500),
  status text not null default 'pending' check (status in ('pending','approved','hidden')),
  created_at timestamptz not null default now());
create index on public.guestbook_entries(status, created_at desc);
create table public.messages(
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 80),
  email text not null check (length(email) between 3 and 120 and email like '%_@_%'),
  message text not null check (length(btrim(message)) between 1 and 2000),
  is_read boolean not null default false, created_at timestamptz not null default now());

-- analytics (written only by the track-visit edge function with the service role)
create table public.visits(
  id uuid primary key default gen_random_uuid(), path text, referrer text, user_agent text, language text,
  screen text, timezone text, created_at timestamptz not null default now());
create index on public.visits(created_at desc);

-- hidden room
create table public.hidden_items(
  id uuid primary key default gen_random_uuid(), title text not null, body text, image_url text,
  sort_order int not null default 0, created_at timestamptz not null default now());
create table private.hidden_room(id int primary key default 1 check (id = 1), pw_hash text not null);
create table private.hidden_attempts(at timestamptz not null default now(), ok boolean not null);

-- RLS on everything
alter table public.profile enable row level security;
alter table public.site_settings enable row level security;
alter table public.travel_places enable row level security;
alter table public.achievements enable row level security;
alter table public.memories enable row level security;
alter table public.journal_posts enable row level security;
alter table public.companies enable row level security;
alter table public.time_capsules enable row level security;
alter table public.time_capsule_contents enable row level security;
alter table public.guestbook_entries enable row level security;
alter table public.messages enable row level security;
alter table public.visits enable row level security;
alter table public.hidden_items enable row level security;
alter table private.admins enable row level security;
alter table private.hidden_room enable row level security;
alter table private.hidden_attempts enable row level security;

do $$ declare t text; begin
  foreach t in array array['travel_places','achievements','memories','journal_posts','companies','time_capsules'] loop
    execute format('create policy "public read published" on public.%I for select to anon, authenticated using (published)', t);
  end loop;
  foreach t in array array['profile','site_settings'] loop
    execute format('create policy "public read" on public.%I for select to anon, authenticated using (true)', t);
  end loop;
  foreach t in array array['profile','site_settings','travel_places','achievements','memories','journal_posts','companies','time_capsules','time_capsule_contents','guestbook_entries','messages','visits','hidden_items'] loop
    execute format('create policy "owner all" on public.%I for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', t);
  end loop;
end $$;

create policy "unlocked capsule content" on public.time_capsule_contents for select to anon, authenticated
  using (exists (select 1 from public.time_capsules c where c.id = capsule_id and c.published and c.opens_at <= now()));
create policy "read approved" on public.guestbook_entries for select to anon, authenticated using (status = 'approved');
create policy "anyone can sign" on public.guestbook_entries for insert to anon, authenticated with check (status = 'pending');
create policy "anyone can send" on public.messages for insert to anon, authenticated with check (is_read = false);

grant select on public.profile, public.site_settings, public.travel_places, public.achievements, public.memories,
  public.journal_posts, public.companies, public.time_capsules, public.time_capsule_contents, public.guestbook_entries to anon;
grant insert on public.guestbook_entries, public.messages to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- hidden room: password is checked in the database, never in the browser
create function public.hidden_room_unlock(pw text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare h text; fails int;
begin
  select count(*) into fails from private.hidden_attempts where at > now() - interval '15 minutes' and not ok;
  if fails >= 10 then raise exception 'too_many_attempts'; end if;
  select pw_hash into h from private.hidden_room where id = 1;
  if h is null or pw is null or extensions.crypt(pw, h) is distinct from h then
    insert into private.hidden_attempts(ok) values (false);
    return null;
  end if;
  return coalesce((select jsonb_agg(to_jsonb(i) order by i.sort_order, i.created_at) from public.hidden_items i), '[]'::jsonb);
end $$;
revoke execute on function public.hidden_room_unlock(text) from public;
grant execute on function public.hidden_room_unlock(text) to anon, authenticated;

create function public.set_hidden_room_password(pw text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'forbidden'; end if;
  if pw is null or length(pw) < 8 then raise exception 'password must be at least 8 characters'; end if;
  insert into private.hidden_room(id, pw_hash) values (1, extensions.crypt(pw, extensions.gen_salt('bf')))
  on conflict (id) do update set pw_hash = excluded.pw_hash;
end $$;
revoke execute on function public.set_hidden_room_password(text) from public, anon;
grant execute on function public.set_hidden_room_password(text) to authenticated;

-- storage bucket for uploads (public read by URL, owner-only write)
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760, array['image/jpeg','image/png','image/webp','image/gif','image/svg+xml','application/pdf'])
on conflict (id) do nothing;
create policy "owner uploads" on storage.objects for insert to authenticated with check (bucket_id = 'media' and (select private.is_admin()));
create policy "owner reads" on storage.objects for select to authenticated using (bucket_id = 'media' and (select private.is_admin()));
create policy "owner updates" on storage.objects for update to authenticated using (bucket_id = 'media' and (select private.is_admin())) with check (bucket_id = 'media' and (select private.is_admin()));
create policy "owner deletes" on storage.objects for delete to authenticated using (bucket_id = 'media' and (select private.is_admin()));

-- starter content
insert into public.profile(id, name, tagline, headline) values (1, 'Al Mubin', 'SIUUU', 'Welcome to my universe');
insert into public.site_settings(key, value) values
 ('hero', '{"left":"AL","right":"MUBIN","kicker":"WELCOME TO THE WORLD","subtitle":"SIUUU","bg_url":"",
   "desktop":{"size":19,"y":0,"gap":4,"travel":38},"tablet":{"size":22,"y":0,"gap":3,"travel":34},"mobile":{"size":27,"y":0,"gap":2,"travel":30}}');
