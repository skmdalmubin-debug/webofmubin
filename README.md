# Al Mubin — Personal Universe

Cinematic personal site with an owner-only admin dashboard.
Plain HTML/CSS/JS front end, Supabase back end (Postgres, Auth, Storage, Edge Functions), hosted on Cloudflare Workers.

All files sit in the repository root (no folders):

| File | Purpose |
| --- | --- |
| `index.html`, `site.css`, `site.js`, `site2.js` | Public site (`site2.js` holds the extra designs, Hidden Room, Collection, My Favourites, Timeline) |
| `admin.html`, `admin.js`, `admin2.js` | Owner and moderator dashboard at `/admin.html` (`admin2.js` holds moderators and the new content types) |
| `config.js` | Supabase URL, **publishable** key, font list, editable-text list |
| `wrangler.jsonc` | Cloudflare deploy config (serves this folder) |
| `.assetsignore` | Keeps everything except the site files off the public web |
| `2026112800000X_*.sql`, `2026113000000X_*.sql`, `2026120100000X_*.sql` | Database schema, RLS, storage, hidden-room functions (apply in file-name order on a new project) |
| `track-visit.ts` | Supabase Edge Function source (visit log + Discord notification) |
| `supabase-config.toml` | Edge function setting (`verify_jwt = false`) |

## Notes

- Admin sign-in supports two-step verification (authenticator app). Once it is turned on, the database itself refuses admin writes from a session that has not passed the code.
- Languages use Google Translate and only load when a visitor picks one.
- Moderators: invitation link, per-section permissions (edit or edit+delete), pause, time limit, up to 50. Enforced by database policies.
- Sections can sit on the website, inside the Hidden Room (served only after the password) or be private.
- Never commit a service-role key. `config.js` holds only the publishable key.
- The owner email that gets admin rights is set in the first SQL file (`private.claim_owner`).
- Private sections are hidden by database policies, not only by the UI.
- Visit tracking runs only after the visitor accepts the consent banner.
- Set the Supabase secret `DISCORD_WEBHOOK_URL` to receive visit notifications in Discord.
- UI ideas adapted from free MotionSites designs: Portfolio About, Stark Minimal Footer, Animated Cards, Wander Far.
