-- Supabase grants broad default privileges; keep anon to exactly what the public site needs (RLS still applies on top).
revoke all on all tables in schema public from anon;
grant select on public.profile, public.site_settings, public.travel_places, public.achievements, public.memories,
  public.journal_posts, public.companies, public.time_capsules, public.time_capsule_contents, public.guestbook_entries to anon;
grant insert on public.guestbook_entries, public.messages to anon;
alter default privileges in schema public revoke all on tables from anon;
