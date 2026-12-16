<p align="center">
  <img src="./public/images/cricdate-banner.svg" alt="CricDate Banner" height="72" />
</p>

<h1 align="center">CricDate</h1>

<p align="center">
  <strong>A fast, minimalist cricket match center, live scoreboard, and analytics web app.</strong><br />
  Live at <a href="https://cricdate.pages.dev">https://cricdate.pages.dev</a>
</p>

---

## Navigation & Feature Showcase

### 1. Matches (`/`), Global Search & India Spotlight
The home Match Center brings together a **site-wide live match search bar** in the header (with instant suggestions for live and upcoming fixtures), the **India Men's Spotlight** hero card, a prioritized **Live Cricket Broadcasts** carousel (India & main international fixtures first), format filters (`T20`, `ODI`, `Test`), status tabs (`All`, `Live`, `Upcoming`, `Finished`, `Starred`), Grid/Compact view modes, and an interactive **Match Calendar** that highlights active match dates and blocks empty dates.

![CricDate Matches, Global Search & Live Broadcasts](./public/images/preview-matches.jpg)

---

### 2. Match Detail (`/matches/:matchKey`) — Live Scoreboard, Commentary & Projections
Clicking any match opens the full Match Detail experience:
- **Responsive Scoreboard Hero:** Clean team flags, run totals, overs, live ball action status, chase equation, CRR, and RRR.
- **Currently at Crease (with 4s & 6s):** Displays active batters (highlighting the striker), runs, balls, `4s`, `6s`, strike rate, and current bowler figures. On mobile, all essentials—batters, striker highlight, bowler stats, current over balls, and current over commentary—are consolidated into a single unified card.
- **Recent Overs Timeline:** Latest overs appear first with bowler names, over run totals, and color-coded ball chips.
- **Ball-by-Ball Commentary & Projected Score:** Full commentary feed on the left with delivery filters (`All`, `Wickets`, `Boundaries`, `Overs`), paired with Run Rate Projections on the right, plus **Timeline**, **Full Scorecard**, and **Pitch & Venue Insights** tabs.

![CricDate Match Detail, Live Crease & Ball-by-Ball Commentary](./public/images/preview-match-detail.jpg)

---

### 3. Series (`/series`, `/series/:sf`) & Season Calendar (`/calendar`)
- **Series:** Browse active and upcoming tournaments, view points tables with NRR and recent form, and click directly into any series match for full details.
- **Calendar:** Switch between `All Fixtures`, `International`, and `Domestic`, filter by month pills, or pick a specific date from the interactive calendar grid where only dates with active fixtures are selectable.

![CricDate Series & Fixtures Calendar](./public/images/preview-calendar-series.jpg)

---

### 4. Teams (`/teams`), Stats (`/stats`), Rankings (`/rankings`) & Player Profiles (`/player/:playerKey`)
- **Teams:** Explore international and domestic teams with overview cards, series history, format-wise records, and current squads.
- **Stats:** Browse tournament archives and player leaderboards across formats and seasons.
- **Rankings:** View ICC Global Rankings for **Teams**, **Batters**, **Bowlers**, and **All-rounders** across Men's and Women's `T20`, `ODI`, and `Test` formats.
- **Player Profiles:** Click any player name from a scorecard, crease card, or ranking row to view their career stats, recent matches, and bio.
- **Light & Dark Themes:** Default clean white background with black text, plus a one-click Dark Theme toggle in the header paired with a theme-adaptive transparent logo.

![CricDate Teams, Stats & ICC Global Rankings](./public/images/preview-analytics.jpg)

---

## Tech Stack

- **Frontend:** React, Vite, React Router, Tailwind CSS, Lucide Icons

---

## Environment Variables

Configure your API base URL via environment variables:

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Set `VITE_API_BASE` in `.env`:
   ```env
   VITE_API_BASE=https://your-api-domain.example.com
   ```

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
   - Open the [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** and select your repository.

2. **Build Settings**
   - **Project name:** `cricdate` (`https://cricdate.pages.dev`)
   - **Production branch:** `main`
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`

3. **Environment Variables**
   - In **Settings** → **Environment variables** (for **Production** and **Preview**), add:
     - **Variable name:** `VITE_API_BASE`
     - **Value:** `https://your-api-domain.example.com` *(without a trailing slash)*

4. **SPA Routing**
   - Cloudflare Pages automatically serves `index.html` for client-side routes when no `404.html` file is present.

5. **Deploy**
   - Click **Save and Deploy**. Every push to `main` automatically rebuilds and publishes to `https://cricdate.pages.dev`.
