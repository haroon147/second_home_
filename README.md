# Second Home Autism Center

Website, mobile app and backend for **Second Home Autism Center**, Park View City, Lahore. *Learn · Play · Grow · Belong.*

| Folder | What it is | Tech |
| --- | --- | --- |
| [`web/`](web/) | Public website, live at https://second-home-eight.vercel.app. Parents book (with free-slot picking and pay at clinic or bank transfer) and can create an account to follow their bookings | React + Vite + Tailwind CSS, hosted on Vercel |
| [`mobile/`](mobile/) | Staff app: doctor panel (bookings, patient history, payment checks, notifications) and admin panel (dashboard, revenue, doctors and timings, fees, clinic settings) | Flutter |
| [`backend/`](backend/) | Database, logins, file storage and security rules. **Start here:** its README has the one-time setup | Firebase (Auth, Firestore). Everything, including uploaded files, is stored in Firestore |

## Shared content

Services, team, fees, articles and all English/Urdu text live in `web/src/data/`.
All of this is copied into Firestore on first-run setup and edited live by the admin in the staff app: fees, doctors, timings, service texts, articles, FAQs, packages and contact details. The files are only the fallback. After editing those files, run

```bash
node mobile/tool/export_content.mjs
```

to refresh `mobile/assets/data/content.json` (used to seed Firestore on first-run setup).

## Quick start

```bash
# Website
cd web && npm install && npm run dev

# Mobile app
cd mobile && flutter pub get && flutter run

# Backend (local emulators)
cd backend && firebase emulators:start
```

## Deploying the website

From `web/`: `npx vercel --prod`. If you connect the GitHub repo to Vercel, set the project's
**Root Directory** to `web` in Vercel → Settings → General.
