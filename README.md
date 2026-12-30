# Second Home Autism Center

Website, mobile app and backend for **Second Home Autism Center**, Park View City, Lahore. *Learn · Play · Grow · Belong.*

| Folder | What it is | Tech |
| --- | --- | --- |
| [`web/`](web/) | Public website, live at https://second-home-eight.vercel.app | React + Vite + Tailwind CSS, hosted on Vercel |
| [`mobile/`](mobile/) | Android and iOS app | Flutter |
| [`backend/`](backend/) | Database, file storage and security rules | Firebase (Firestore, Storage) |

## Shared content

Services, team, fees, articles and all English/Urdu text live in `web/src/data/`.
The app uses the same content: after editing those files, run

```bash
node mobile/tool/export_content.mjs
```

to refresh `mobile/assets/data/content.json`.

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
