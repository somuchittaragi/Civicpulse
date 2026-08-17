# CivicPulse

Report. Resolve. Repeat. — a civic complaint accountability system with
in-app GPS-tagged photo capture, an escalation clock that alerts a
supervisor if a complaint sits unacknowledged for 24 hours, and a
contractor accountability registry that flags repeat missed deadlines.

This guide assumes no prior web development experience. Follow the steps
in order. It takes about 20 minutes the first time.

---

## What you're setting up

- **Next.js** — the app itself (React + pages + API routes)
- **Supabase** — free hosted database, user login/signup, and photo storage
- **Vercel** — hosts the live website, and runs the hourly escalation check

You don't need to install a database or write authentication code — both
are already built and just need to be connected to your own free Supabase
project.

---

## Step 1 — Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and sign up (free).
2. Click **New Project**. Pick any name and password (save the password
   somewhere — you likely won't need it again, but keep it safe).
3. Wait about two minutes for the project to finish setting up.

## Step 2 — Run the database schema

1. In your new Supabase project, open **SQL Editor** (left sidebar).
2. Click **New query**.
3. Open the file `supabase/schema.sql` from this project, copy the whole
   thing, paste it into the SQL editor, and click **Run**.
4. You should see "Success. No rows returned." This created:
   - a `profiles` table (who's a citizen / department staff / supervisor)
   - a `complaints` table (every report, with its full history)
   - an `app_config` table (just the contractor fault threshold)
   - a `complaint-photos` storage bucket for before/after photos
   - all the security rules (RLS policies) that keep citizens from seeing
     each other's data, and department staff from seeing other departments

## Step 3 — Get your API keys

1. In Supabase, go to **Settings → API**.
2. You'll need three values for the next step:
   - **Project URL**
   - **anon public** key
   - **service_role** key (click "Reveal" — keep this one secret, never
     put it in code that runs in the browser)

## Step 4 — Connect the app to Supabase

1. In this project folder, copy `.env.local.example` to a new file named
   `.env.local`.
2. Paste in the three values from Step 3.
3. For `CRON_SECRET`, make up any long random string yourself (e.g. mash
   your keyboard for 20 characters). Just remember what you used — you'll
   enter the same value into Vercel in Step 7.

## Step 5 — Run it locally (optional, but recommended first)

```
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You should see the
sign-in page. Click **Create an account**, sign up as a Citizen, and try
reporting an issue — your browser will ask for camera and location
permission (allow both). Camera access works on `localhost` without HTTPS,
so this is a safe place to test before deploying.

To test the full loop, sign up two more test accounts in two other
browser tabs (or an incognito window) — one as **Dept. Staff** (pick a
department) and one as **Supervisor** — so you can accept, start, and
complete a complaint end-to-end.

## Step 6 — Push this project to GitHub

1. Create a new empty repository on [github.com](https://github.com).
2. In this project folder:
   ```
   git init
   git add .
   git commit -m "CivicPulse"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
   git push -u origin main
   ```
   (`.env.local` is already excluded via `.gitignore` — your keys won't
   be uploaded.)

## Step 7 — Deploy on Vercel

1. Go to [vercel.com](https://vercel.com), sign up, click **Add New →
   Project**, and import the GitHub repo you just created.
2. Before clicking Deploy, open **Environment Variables** and add the
   same four values from your `.env.local` file:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `CRON_SECRET`
3. Click **Deploy**. In a minute or two you'll get a live URL like
   `civicpulse.vercel.app` — that's your real, hosted website.

Vercel will automatically run the escalation check every hour (see
`vercel.json`) using the `CRON_SECRET` you set, so complaints escalate
even if nobody has the app open.

---

## Testing the 24-hour escalation without waiting 24 hours

The SLA window is defined in `lib/constants.js` as `SLA_HOURS = 24`. For a
demo or hackathon judging session, you have two options:

- **Temporarily lower it**, e.g. `SLA_HOURS = 0.02` (about a minute),
  redeploy, demo the escalation live, then set it back to `24` for real
  use.
- **Trigger the sweep manually** at any time by calling the escalation
  endpoint yourself:
  ```
  curl -X POST https://YOUR-APP.vercel.app/api/escalate \
    -H "Authorization: Bearer YOUR_CRON_SECRET"
  ```
  This is the same thing Vercel Cron calls automatically every hour.

---

## How roles and accounts work

There's no admin-approval step in this version — anyone can sign up and
pick their own role (Citizen / Dept. Staff / Supervisor) on the signup
page. That's fine for a demo or pilot. For a real municipal rollout,
you'd want to lock down who can sign up as Dept. Staff or Supervisor
(e.g. an invite-only signup, or a separate admin approval step) — flag
this to whoever picks up the project next.

## Project structure

```
pages/            Every screen (Next.js turns each file into a URL)
  citizen/        Citizen dashboard, report flow, map
  dept/           Department queue, map
  supervisor/     Overview, escalations, contractors, all complaints, map
  complaint/[id]  Shared detail page with Accept / Start Work / Complete
  api/escalate.js The cron-triggered backend escalation sweep
components/       Reusable UI pieces (camera, cards, modal, map, layout)
lib/              Supabase client, auth context, constants, fault logic
styles/           globals.css (all component styles) + tokens.css (colors/fonts)
supabase/schema.sql   Run this once in Supabase to set up the database
```

## Known limitations to mention if you're pitching this

- Contractor "faults" are based on missing their own stated ETA — a
  deliberate choice to keep the metric objective, not a subjective score.
- Signup currently self-assigns roles (see "How roles and accounts work"
  above) — fine for a demo, needs tightening for production.
- Camera/GPS capture requires the site to be served over HTTPS (Vercel
  does this automatically) and the user to grant browser permissions.
