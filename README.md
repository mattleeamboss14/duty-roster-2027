# Duty Roster 2027

A clean Monday-to-Sunday work duty calendar starting from **January 1, 2027** with **AM**, **PM**, and **N** slots, custom color-coded duty presets, daily remarks, preloaded **2027 Hong Kong public holidays**, custom holidays, and shareable **friend groups** — designed for **\$0 hosting with no credit card** using **GitHub Pages + Supabase Free Tier**.

## Features

- **Monday–Sunday Calendar (Month & Week Views):** Every day from 2027 onwards separated into **AM**, **PM**, and **N** slots.
- **Custom Presets + Free Text:** Quick-tap color-coded duty codes (`D`, `ON`, `SB`, `WFH`, `OFF`, `AL`, `MC`) plus free-text details for every slot.
- **Quick Fill Paint Mode:** Pick a preset brush and single-click slots directly on the calendar to fill a whole month in seconds.
- **Daily Remarks:** Record extra duties, meetings, handovers, or shift swaps for every day.
- **2027 Hong Kong General Holidays:** All 17 official gazetted holidays preloaded, toggleable, plus custom dates.
- **Friend Groups with Unique Links:** Create separate groups, copy each group's unique invite link (`#/group/<code>`), and compare everyone side-by-side in **Week Matrix** or **Month Grid**. Highlight who is **Off / Free** on AM, PM, or N.
- **One Personal Schedule Across All Groups:** Update your roster once and toggle sharing on/off per group.
- **Backup & Export:** Download/restore JSON backups or export monthly / full-year CSV spreadsheets.
- **Works Immediately:** Starts in Local Preview mode with sample friends so you can use and test everything right away before turning on live cloud sync.

## 2-Minute Setup for Live Group Links (\$0, No Credit Card)

### 1. Create a free Supabase project
1. Go to [supabase.com](https://supabase.com/dashboard) and sign up (no credit card required).
2. Click **New Project** and choose a nearby region (e.g. `East Asia (Singapore)` or `Northeast Asia (Tokyo)`).
3. Open **SQL Editor → New Query**, paste the full contents of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**.
   - This creates the tables, **Row-Level Security** policies (friends can view everyone in shared groups, and edit **only their own** duty), unique invite-link RPCs, and Realtime updates.
4. Go to **Project Settings → API** and copy:
   - **Project URL**
   - **anon / public key**

### 2. Connect GitHub Pages (so every friend opening your link connects automatically)
1. In this repo, open `public/supabase-config.json` and paste your URL and key:
   ```json
   {
     "url": "https://YOUR-PROJECT.supabase.co",
     "anonKey": "YOUR-ANON-PUBLIC-KEY"
   }
   ```
   *(Alternatively, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in GitHub → Settings → Secrets and variables → Actions → Variables.)*
2. Enable **Settings → Pages → Source: GitHub Actions**.
3. Wait ~30 seconds for the **Deploy to GitHub Pages** workflow to turn green!
4. Share your live link (`https://<your-username>.github.io/<repo>/`) — and in Supabase **Authentication → URL Configuration**, add that URL to **Site URL** and **Redirect URLs** so magic-link sign-in emails redirect right back to your app.

> **Tip:** Supabase's free tier pauses after 7 days of zero traffic and resumes with 1 click from the Supabase dashboard.

## Local Development

```bash
npm install
npm run dev
```
