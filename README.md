# CricDate

**Live Site:** [https://cricdate.pages.dev](https://cricdate.pages.dev)

A fast, clean, open-source cricket match center and analytics web app built with React, Vite, and Tailwind CSS.

---

## Site Preview & Features

| Section | Description |
| --- | --- |
| **Matches (`/`)** | Real-time live scores, **India Spotlight** hero card, **Interactive Match Calendar** (highlights dates with fixtures and blocks empty dates), format filters (`T20`, `ODI`, `Test`), status tabs (`All`, `Live`, `Upcoming`, `Finished`, `Starred`), Grid & Compact views, and tournament grouping. |
| **Match Detail (`/matches/:matchKey`)** | Live ball-by-ball commentary, over-by-over summary, match timeline, full batting/bowling scorecard, partnerships, fall of wickets, and pitch/venue insights. |
| **Series (`/series` & `/series/:sf`)** | Upcoming and active series with fixtures, form guides, and series overviews. |
| **Calendar (`/calendar`)** | Interactive season calendar with International / Domestic filters, month pills, and date-picker filtering. |
| **Teams (`/teams`)** | Team directory with overview, matches & series, records & stats, and current squads. |
| **Stats (`/stats`)** | Tournament archives and player leaderboards across formats and seasons. |
| **Rankings (`/rankings`)** | ICC Global Rankings for Teams, Batters, Bowlers, and All-Rounders (Men & Women across `T20`, `ODI`, `Test`). |
| **Player Profile (`/player/:playerKey`)** | Player bio, career stats, recent matches, and media. |
| **Light & Dark Themes** | Clean white-background / black-text default theme with a one-click Dark Theme toggle and a theme-adaptive transparent logo & banner. |

---

## Environment Variables

All backend API endpoints are hidden from source code and configured via environment variables.

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Set your backend API base URL in `.env`:
   ```env
   VITE_API_BASE=https://your-backend-api.example.com
   ```
   > Leave `VITE_API_BASE` empty only if you are serving `/api/*` from the same origin or a local Vite dev proxy.

---

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

---

## Deploy to Cloudflare Pages (`cricdate.pages.dev`)

1. **Connect Repository**
   - Log in to the [Cloudflare Dashboard](https://dash.cloudflare.com/) and go to **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
   - Select your GitHub repository (`Cricdate`).

2. **Configure Build Settings**
   - **Project name:** `cricdate` (gives you `https://cricdate.pages.dev`)
   - **Production branch:** `main`
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - *(If your repo has `cricdate/` as a subfolder, set **Root directory** to `cricdate`.)*

3. **Add Environment Variables**
   - In **Settings** → **Environment variables**, add for both **Production** and **Preview**:
     - **Variable name:** `VITE_API_BASE`
     - **Value:** `https://your-backend-api.example.com` *(your deployed backend URL, without a trailing slash)*

4. **SPA Routing**
   - `public/_redirects` (`/* /index.html 200`) is already included so client-side routes (`/series`, `/calendar`, `/teams`, `/stats`, `/rankings`, `/matches/:id`, `/player/:id`) work on direct reload at `https://cricdate.pages.dev`.

5. **Deploy**
   - Click **Save and Deploy**. Every push to `main` will automatically rebuild and publish to `https://cricdate.pages.dev`.
