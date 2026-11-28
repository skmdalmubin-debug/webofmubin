# Al Mubin — Personal Universe

Cinematic black-and-white personal site with an owner-only admin dashboard.
Plain HTML/CSS/JS front end, Supabase back end, hosted on Cloudflare Workers.

All files sit in the repository root (no folders):

| File | Purpose |
| --- | --- |
| `index.html` | Public site |
| `admin.html` | Owner dashboard (`/admin.html`) |
| `wrangler.jsonc` | Cloudflare deploy config (serves this folder) |
| `.assetsignore` | Keeps everything except the two HTML pages off the public web |
| `20261128000001_universe_core_schema.sql`, `...02_am_i_admin_helper.sql`, `...03_tighten_anon_grants.sql` | Database schema, RLS, storage and hidden-room functions (already applied to the Supabase project; apply in this order on a new project) |
| `track-visit.ts` | Supabase Edge Function source (visit log + Discord notification) |
| `supabase-config.toml` | Edge function setting (`verify_jwt = false`) |

## Notes

- Visit tracking runs only after the visitor accepts the consent banner.
- Set the Supabase secret `DISCORD_WEBHOOK_URL` to receive visit notifications in Discord.
- The browser files contain only the Supabase project URL and publishable key. Never commit the service-role key.
- The owner email that gets admin rights is set in the first SQL file (`private.claim_owner`).
- UI ideas adapted from free MotionSites designs: Portfolio About, Stark Minimal Footer, Animated Cards.
