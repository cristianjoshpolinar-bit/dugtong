# DUGTONG — Waste Management Platform for Barangay Mintal

DUGTONG ("to connect") is a mobile-first web app (installable as a Progressive Web App) for Project DUGTONG's community-based solid waste management in **Barangay Mintal, Davao City**.

> **This is a demonstration prototype.** Sign-in, payments, and push notifications are **simulated**. All data is **sample data** saved only in your browser. Map locations and routes are **illustrative**, not verified facility data.

---

## 1. How to run it (beginner-friendly)

You only need **Node.js** (free).

1. Install Node.js 20 or newer from <https://nodejs.org> (choose "LTS").
2. Open a terminal (Windows: *Command Prompt* or *PowerShell*; Mac: *Terminal*) in this `dugtong` folder.
3. Install the app's building blocks (first time only):
   ```bash
   npm install
   ```
4. Start the app:
   ```bash
   npm run dev
   ```
5. Open **http://localhost:5173** in your browser.

To test on your phone: connect the phone to the same Wi-Fi, run `npm run dev -- --host`, and open the "Network" address shown in the terminal.

To stop the app, press `Ctrl + C` in the terminal.

### Build a production version
```bash
npm run build
npm run preview
```
The finished site is in the `dist/` folder and can be uploaded to any free static host (Netlify, Vercel, Cloudflare Pages, GitHub Pages). Configure the host to send all routes to `index.html`.

---

## 2. Demonstration accounts

On the Welcome or Sign-in screen, tap any demo account. Or sign in by email with password **`demo1234`**:

| Role | Email | What to try |
|---|---|---|
| Household / Resident | `resident@demo.dugtong.ph` | Home, schedule, report, Collection Champion |
| Market Vendor | `vendor@demo.dugtong.ph` | Market schedules, Business Analytics (premium) |
| Landlord (Premium) | `landlord@demo.dugtong.ph` | Digital waste cards, renter orientation |
| Stakeholder (CENRO, sample) | `stakeholder@demo.dugtong.ph` | Assigned reports, collection status, MEL |
| Barangay Administrator | `admin@demo.dugtong.ph` | Full Admin Console |

You can also **create a new account** (email, or simulated Google/Facebook) to go through the full onboarding.

**Reset everything:** Profile → *Reset all demonstration data*.

---

## 3. What's included

| Feature | Where |
|---|---|
| Welcome, sign-in, registration, account recovery, onboarding (role, purok 1–24, profile, privacy consent) | `/`, `/login`, `/register`, `/recover`, `/onboarding` |
| Personalized home (countdown, announcements, points, rank, IEC, notifications) | `/home` |
| Collection schedule — week/month/upcoming, purok filter, statuses, reminders, calendar export (.ics) | `/schedule` |
| GIS map (Leaflet + OpenStreetMap) — collection points, MRFs, routes, stakeholders, incidents, search, filters, my location, GeoJSON layers | `/map` |
| IEC library — 4 waste streams, searchable item directory, materials, FAQs, RA 9003, fees, roles; English & Cebuano | `/learn` |
| Community reporting — categories, photo, map pin, reference number, status timeline | `/report`, `/reports` |
| Notification center — read/unread, history, preferences, browser alerts | `/notifications` |
| **Collection Point Champion Challenge** — collection points (not individuals) compete in quarterly rounds; verified points, rankings (residential points / market points / puroks), milestones, claims, winners | `/champion` |
| **Digital waste card** (landlords/landladies, free) — monthly card, new-renter orientation log with renter confirmation, inspection results, 2-consecutive-pass status | `/properties` |
| Premium plans (simulated), property tools, business analytics, recyclables marketplace | `/premium`, `/properties`, `/business`, `/marketplace` |
| **Admin Console** — dashboard, reports, schedules, announcements, GIS upload, IEC, Champion Challenge admin (incl. collection point list), rental waste-card monitoring & inspections, MEL, updates, users & stakeholders, revenue, audit log | `/console/*` |

### Key rules built into the app
- **Nobody can give themselves admin or stakeholder access.** Those choices create a *pending request* that an existing admin must approve.
- **Collection points compete, not households.** Scores come from verified inspections of each collection point; member claims stay "pending" until an admin approves them.
- **Households do not see biodegradable collection** (they compost at home); market vendors still do.
- **The digital waste card is free** and only inspections recorded by Barangay staff count as verified.
- **Premium never affects** points, rankings, rewards, or results.
- **Leaderboards show only collection points and puroks** — never names, addresses, contact details, or tenant records.
- **App usage is not treated as proof of compliance** in the MEL dashboard; official indicator values are entered separately with a data source and verification status.
- Every administrative action is written to the **audit log**.

---

## 4. Technology (all free and open source)

React + TypeScript · Vite · Tailwind CSS · Lucide icons · React Router · Leaflet + OpenStreetMap · Recharts · vite-plugin-pwa.

### Project layout
```
src/
  lib/          types.ts (data model), store.tsx (all data actions), utils, i18n, constants
  data/         seed.ts (sample data), iec.ts (education content, waste directory, FAQs)
  components/   ui.tsx (design system), MapView, Countdown, badges, timeline…
  layouts/      AppLayout (bottom tabs / sidebar), ConsoleLayout (admin)
  pages/auth    welcome, login, register, recover, onboarding
  pages/app     community screens
  pages/admin   console screens
supabase/schema.sql   database schema + example security rules for a real backend
```

---

## 5. Adding real data and services later

- **Official GIS data:** Admin Console → *GIS Map Data* → upload a GeoJSON file and mark it *Verified*. Coordinates must be longitude/latitude (WGS84). A template file can be downloaded there.
- **Real backend (Supabase, free tier):** create a project, run `supabase/schema.sql` in the SQL editor, enable Google/Facebook providers under Authentication, then replace the functions in `src/lib/store.tsx` with Supabase calls (each action is one function, so they can be swapped one at a time).
- **Payments:** the subscription flow in `store.tsx → subscribe()` is where a payment gateway would be connected.
- **Push notifications:** notifications are created in `store.tsx → pushNotif()`; that is where a push service would be called.
- **Cebuano translations** are drafts and should be reviewed by a native speaker.
- **Sample values** (schedules, fees, prices, scoring criteria, MEL baselines/targets) are all editable in the Admin Console.

## 6. Privacy & security note

The prototype was designed with the Philippine **Data Privacy Act of 2012 (RA 10173)** in mind (consent, data minimisation, data download and account deletion, restricted access, audit logs). It has **not** undergone a formal compliance or security review. In demo mode, data lives only in the browser and demo passwords are not secure — do not enter real personal information.
