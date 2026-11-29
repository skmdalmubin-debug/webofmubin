-- 1. sections: owner-controlled order + public/private switch (enforced by RLS, not just the UI)
create table public.sections(
  key text primary key, label text not null, blurb text,
  visible boolean not null default true, sort_order int not null default 0,
  updated_at timestamptz not null default now());
alter table public.sections enable row level security;
create policy "public read" on public.sections for select to anon, authenticated using (true);
create policy "owner all" on public.sections for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
grant select on public.sections to anon;
grant select, insert, update, delete on public.sections to authenticated;
insert into public.sections(key,label,blurb,sort_order) values
 ('about','About','The person behind the universe.',1),
 ('travel','Travel','Places I have been, with the stories behind each trip.',2),
 ('achievements','Achievements','Milestones, awards and moments that mattered.',3),
 ('memories','Memories','Little notes pinned to the board.',4),
 ('journal','Journal','Pages from my notebook.',5),
 ('companies','Companies','What I am building, one company at a time.',6),
 ('guestbook','Guest Book','Leave a few words in the book.',7),
 ('hidden','Hidden Room','Invitation only.',8),
 ('capsule','Time Capsule','Sealed messages that open on a set date.',9),
 ('contact','Contact','Say hello.',10);

-- 2. travel: trips with many photos, each with its own description
alter table public.travel_places add column place text, add column slug text;
create unique index travel_places_slug_key on public.travel_places(slug) where slug is not null;
create table public.travel_photos(
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.travel_places(id) on delete cascade,
  image_url text not null, caption text, sort_order int not null default 0,
  created_at timestamptz not null default now());
create index on public.travel_photos(place_id, sort_order);
alter table public.travel_photos enable row level security;
create policy "public read" on public.travel_photos for select to anon, authenticated
  using (exists (select 1 from public.travel_places p where p.id = place_id));
create policy "owner all" on public.travel_photos for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
grant select on public.travel_photos to anon;
grant select, insert, update, delete on public.travel_photos to authenticated;

-- 3. achievements: issuer + category
alter table public.achievements add column issuer text, add column category text;

-- 4. companies: enough fields for a full mini-site per company
alter table public.companies
  add column tagline text, add column cover_url text,
  add column accent_color text not null default '#1e2429' check (accent_color ~ '^#[0-9a-fA-F]{6}$'),
  add column founded_year int, add column location text,
  add column stats jsonb not null default '[]', add column services jsonb not null default '[]',
  add column milestones jsonb not null default '[]', add column team jsonb not null default '[]',
  add column gallery jsonb not null default '[]', add column links jsonb not null default '[]';

-- 5. a private section really disappears: public read policies now check the section switch
do $$ declare r record; begin
  for r in select * from (values ('travel_places','travel'),('achievements','achievements'),('memories','memories'),
      ('journal_posts','journal'),('companies','companies'),('time_capsules','capsule')) v(t,s) loop
    execute format('drop policy "public read published" on public.%I', r.t);
    execute format('create policy "public read published" on public.%I for select to anon, authenticated using (published and exists (select 1 from public.sections s where s.key = %L and s.visible))', r.t, r.s);
  end loop;
end $$;
drop policy "read approved" on public.guestbook_entries;
drop policy "anyone can sign" on public.guestbook_entries;
create policy "read approved" on public.guestbook_entries for select to anon, authenticated
  using (status = 'approved' and exists (select 1 from public.sections s where s.key = 'guestbook' and s.visible));
create policy "anyone can sign" on public.guestbook_entries for insert to anon, authenticated
  with check (status = 'pending' and exists (select 1 from public.sections s where s.key = 'guestbook' and s.visible));
drop policy "anyone can send" on public.messages;
create policy "anyone can send" on public.messages for insert to anon, authenticated
  with check (is_read = false and exists (select 1 from public.sections s where s.key = 'contact' and s.visible));

create or replace function public.hidden_room_unlock(pw text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare h text; fails int;
begin
  if not exists (select 1 from public.sections where key = 'hidden' and visible) then return null; end if;
  select count(*) into fails from private.hidden_attempts where at > now() - interval '15 minutes' and not ok;
  if fails >= 10 then raise exception 'too_many_attempts'; end if;
  select pw_hash into h from private.hidden_room where id = 1;
  if h is null or pw is null or extensions.crypt(pw, h) is distinct from h then
    insert into private.hidden_attempts(ok) values (false);
    return null;
  end if;
  return coalesce((select jsonb_agg(to_jsonb(i) order by i.sort_order, i.created_at) from public.hidden_items i), '[]'::jsonb);
end $$;

-- 6. settings: brand (logo), text styles, hero cut-out photo
update public.site_settings set value = value || '{"fg_url":""}'::jsonb where key = 'hero';
insert into public.site_settings(key, value) values
  ('brand', '{"logo_url":"","logo_h":34,"name":"Al Mubin"}'),
  ('styles', '{}')
on conflict (key) do nothing;
