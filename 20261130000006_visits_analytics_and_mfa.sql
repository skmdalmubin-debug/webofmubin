-- richer visitor analytics (no IP address is stored)
alter table public.visits
  add column session_id text, add column country text, add column region text, add column city text,
  add column os text, add column os_version text, add column browser text, add column device_type text,
  add column device_model text, add column utm jsonb;
create index on public.visits(country);

-- two-step verification: once the owner has a verified authenticator, admin rights require an aal2 session
create or replace function private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.admins where user_id = (select auth.uid()))
     and ( (select auth.jwt() ->> 'aal') = 'aal2'
           or not exists (select 1 from auth.mfa_factors f where f.user_id = (select auth.uid()) and f.status = 'verified') )
$$;
