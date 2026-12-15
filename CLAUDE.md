# Weight tracker: notes for AI assistants

The owner doesn't write code; AI makes every change. **Simplicity is the main goal.** Prefer
the smallest change that works, keep the file layout below, and explain changes in plain
English.

## How it works

- Static site served by **GitHub Pages** from the `main` branch root. Pushing to `main` deploys.
- **No build step, no npm dependencies.** Plain HTML, CSS and JavaScript modules
  (`<script type="module">`). Third-party code comes from jsDelivr with an exact version.
- **Supabase** provides sign-in (email + password) and the Postgres database.
  Supabase JS v2 is imported lazily in `js/data.js`. Chart.js 4 is loaded in `charts.html`
  as the global `Chart`.
- Sign-ups are turned off in Supabase; users are created in the Supabase dashboard.
  There is deliberately no sign-up or password-reset page.

## Files

| File | Purpose |
|---|---|
| `index.html` + `js/login.js` | Sign-in page |
| `log.html` + `js/log.js` | Enter a weight; recent entries (tap to edit, ✕ to delete) |
| `charts.html` + `js/charts.js` | Tiles, weight chart (dots, 7-day average, dashed trend line), week-by-week bars, table |
| `js/data.js` | **The only file that talks to Supabase.** Auth + `listWeights`, `saveWeight`, `deleteWeight`. Also the demo backend |
| `js/stats.js` | Pure maths (averages, trend line, weekly changes). No DOM, unit-tested |
| `js/common.js` | Sign-in guard (`requireUser`), units, date and number formatting |
| `js/config.js` | Supabase URL + publishable key (public by design). Empty = demo mode |
| `css/style.css` | All styles. Colours are CSS variables, with a dark-mode block |
| `supabase/schema.sql` | Database table, Row Level Security, grants. Re-runnable |
| `.github/workflows/keep-alive.yml` | Pings Supabase twice a week so the free project isn't paused |
| `tests/` | `node:test` tests for `js/stats.js` |
| `tools/serve.js` | Zero-dependency local web server (`npm start`) |

## Conventions

- Weights are **stored in kg** (`weight_kg`, 2 decimals). The kg/lb choice is per device in
  `localStorage` and is applied only when displaying (`toDisplay` / `fromDisplay` / `fmtWeight`).
- Dates are `'YYYY-MM-DD'` strings (the user's local day). For maths, convert with
  `dayNumber()`; format with `fmtDate()`, which uses UTC so dates never shift by time zone.
- One weight per user per day: `saveWeight` upserts on `(user_id, date)`.
- Each page script starts with `await requireUser()`.
- Keep pages working in **demo mode** (empty `js/config.js`, data in `localStorage`) so changes
  can be tested without real credentials. Any new data function needs a demo branch too.
- Chart styling: 2px lines, dots with a surface-coloured ring, recessive grid, single blue
  accent, no dual axes, colours read from CSS variables so dark mode works.
- Mobile first: check layouts at phone width (375px).

## Database changes

Edit `supabase/schema.sql` so it stays re-runnable (`if not exists`, `create or replace`,
`drop policy if exists`) and tell the owner to run it in Supabase's **SQL Editor**. New tables
need Row Level Security, a policy limited to `auth.uid()`, and an explicit
`grant ... to authenticated` (Supabase no longer exposes new tables to the API automatically).

## Checking your work

1. `npm test`
2. `npm start`, open http://localhost:8000 with `js/config.js` empty (demo mode), sign in with
   anything, use **Fill with sample data**, and check the log and charts pages, including at
   phone width and in dark mode.
3. If you emptied `js/config.js` to test demo mode, put the real values back before
   committing (check `git diff`).

## Security rules

- Only the Supabase **publishable** (or legacy *anon*) key may appear in the code. Never a
  `secret` / `service_role` key, database password or user password.
- Data access is protected by Row Level Security in `supabase/schema.sql`. Don't weaken it.
