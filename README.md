# Al Mubin — Personal Universe

Cinematic personal site with an owner-only admin dashboard.
Plain HTML/CSS/JS front end, Supabase back end (Postgres, Auth, Storage, Edge Functions), hosted on Cloudflare Workers.

All files sit in the repository root (no folders):

| File | Purpose |
| --- | --- |
| `index.html`, `site.css`, `site.js` | Public site |
| `admin.html`, `admin.js` | Owner dashboard at `/admin.html` |
| `config.js` | Supabase URL, **publishable** key, font list, editable-text list |
| `wrangler.jsonc` | Cloudflare deploy config (serves this folder) |
| `.assetsignore` | Keeps everything except the site files off the public web |
| `2026112800000X_*.sql`, `20261130000005_*.sql` | Database schema, RLS, storage, hidden-room functions (apply in file-name order on a new project) |
| `track-visit.ts` | Supabase Edge Function source (visit log + Discord notification) |
| `supabase-config.toml` | Edge function setting (`verify_jwt = false`) |

## Notes

- Never commit a service-role key. `config.js` holds only the publishable key.
- The owner email that gets admin rights is set in the first SQL file (`private.claim_owner`).
- Private sections are hidden by database policies, not only by the UI.
- Visit tracking runs only after the visitor accepts the consent banner.
- Set the Supabase secret `DISCORD_WEBHOOK_URL` to receive visit notifications in Discord.
- UI ideas adapted from free MotionSites designs: Portfolio About, Stark Minimal Footer, Animated Cards, Wander Far.
