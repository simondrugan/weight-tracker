# ⚖️ Weight tracker

A simple, free weight tracker you can use from any phone or computer.

- **Sign in** with your email and password.
- **Log** today's weight in a couple of taps (kg or lb). Tap an old entry to fix it.
- **Charts**: your weigh-ins, a 7-day average, a straight trend line, how much you
  change per week, and a week-by-week view. Switch between 1 month, 3 months,
  6 months, 1 year or everything.

It costs nothing to run:

| Piece | What it does | Cost |
|---|---|---|
| [GitHub Pages](https://pages.github.com) | Hosts the website, straight from this repository | Free |
| [Supabase](https://supabase.com) | Sign-in and the database that stores your weights | Free plan |

Every change pushed to the `main` branch goes live on the website within about a minute.

---

## One-time setup (about 10 minutes)

### 1. Create the database (Supabase)

1. Go to [supabase.com](https://supabase.com), sign up (signing in with GitHub is easiest)
   and click **New project**. Give it a name such as `weight-tracker`, choose a database
   password (you won't need it for the app) and pick the region nearest you.
2. When the project is ready, open **SQL Editor** in the left sidebar, paste in everything
   from [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
   You should see "Success. No rows returned".
3. Create your login: **Authentication → Users → Add user → Create new user**.
   Enter your email and a password and tick **Auto Confirm User**.
4. Stop strangers from creating accounts: **Authentication → Sign In / Providers** and turn
   off **Allow new users to sign up**, then save.
5. Find your two connection details: click **Connect** at the top of the project page
   (or **Project Settings → API Keys**). You need the **Project URL**
   (`https://something.supabase.co`) and the **Publishable key** (`sb_publishable_…`).

### 2. Connect the website to the database

Put those two values into [`js/config.js`](js/config.js) (on GitHub: open the file and
click the pencil icon, or just give them to your AI assistant):

```js
export const SUPABASE_URL = 'https://something.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_...';
```

The publishable key is **meant** to be public. The database only lets each signed-in
person see their own weights. Never put a key labelled *secret* or *service_role* here.

### 3. Turn on the website (GitHub Pages)

In this repository on GitHub: **Settings → Pages**. Under *Build and deployment* choose
**Deploy from a branch**, pick **main** and **/ (root)**, then **Save**.
After a minute your site is at `https://<your-github-username>.github.io/<repository-name>/`.

Bookmark it, or on your phone use **Share → Add to Home Screen** so it opens like an app.

---

## Everyday use

- **Adding family members:** create another user in Supabase
  (**Authentication → Users → Add user**). Everyone only sees their own data.
- **Forgot your password:** in Supabase, **Authentication → Users**, click the user and set a
  new password.
- **Your data:** it's in Supabase under **Table Editor → weights**, where you can view it,
  edit it or export it as CSV.
- **Free plan pausing:** Supabase pauses free projects after about a week of no use.
  The included GitHub Action (`.github/workflows/keep-alive.yml`) pings it twice a week so
  this shouldn't happen. If it ever does, open the project in Supabase and click **Restore**.

## Making changes with AI

The project is deliberately plain: HTML, CSS and JavaScript files with no build step and
nothing to install. Instructions for AI assistants are in [`CLAUDE.md`](CLAUDE.md).

Typical workflow: ask the AI for a change → it edits the files, tests them locally and pushes
to GitHub → the website updates itself.

## Trying it on your computer

With [Node.js](https://nodejs.org) installed:

```
npm start     # then open http://localhost:8000
npm test      # checks the chart maths
```

If `js/config.js` is empty the app runs in **demo mode**: any email and password work and
data is only kept in that browser. Handy for trying out changes safely.
