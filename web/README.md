# Second Home – Website

The website for **Second Home Autism Center**, Park View City, Lahore. *Learn · Play · Grow · Belong.*

This is the **frontend only**, built with React + Vite + Tailwind CSS v4. It works in **English and اردو**: the Urdu version uses a Nastaliq font and right-to-left layout.

## Pages

| Page | Route |
| --- | --- |
| Home | `/` |
| Services (10), each with its own page: description, who it helps, what a session looks like, **Book now** | `/services`, `/services/:slug` |
| Team: profiles with qualifications, experience and services | `/team` |
| Online booking: service, clinician, date, time, child's name and age, contact number, WhatsApp or SMS confirmation | `/book` |
| Confidential fee concession form, with an optional document upload and a privacy notice | `/concession` |
| Fees & packages, with a note about concessions | `/fees` |
| Online video consultations | `/online` |
| Parent resources: articles and FAQs | `/resources`, `/resources/:slug` |
| Contact & location: map, timings, phone, WhatsApp | `/contact` |

## Staff panels

Two private areas, loaded only when opened (code in `src/admin/`), using the same logins as the staff app:

| Link | Who | What |
|---|---|---|
| `/secondhomeadmin` | the one clinic admin (`admin@secondhome.com`) | dashboard and revenue, all bookings and their actions, doctors (logins, services, weekly timings, leave days), services and fees, website content (articles, FAQs, packages, service texts), clinic and payment settings, registered parents, doctor accounts, concession requests, change password, fill in missing content |
| `/secondhomedoctor` | doctors added by the admin | their own bookings (today, requests, upcoming, past) with confirm / payment / done / no-show / cancel, returning-patient history, payment proofs, leave days, change password |

Both show new bookings live while open. What each person may read or change is enforced by `backend/firestore.rules`.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in /dist
```

## Logo

The logo files are in `public/`:

| File | Used for |
| --- | --- |
| `logo-icon.svg` | Mark only (house, children, puzzle heart): header, footer and browser tab icon |
| `logo-badge.svg` / `logo-badge.png` | Round badge with name and tagline: link previews (`og:image`) |
| `logo-horizontal.svg` | Wide version with the name, for print or partner sites |
| `apple-touch-icon.png` | Icon when the site is added to an iPhone home screen |

If `logo-icon.svg` is missing, the site shows a simple drawn mark instead.

## Styling

Tailwind CSS v4. The brand colours (taken from the logo), fonts and animations are defined in the `@theme` block in `src/index.css`, along with a few shared component classes (`btn`, `input`, `card`, `kicker`). Use `rtl:` for right-to-left tweaks and the custom `ur:` variant for Urdu-only styles.

## Adding Second Home's details

All the content is in `src/data/`. Anything in `[square brackets]` is a placeholder waiting for Second Home's information:

- `clinic.js`: address and phone (both already filled in from the logo), WhatsApp number (assumed to be the same as the phone number), email, timings, booking time slots, social links, number of days for a concession decision
- `team.js`: names, photos (put them in `public/team/` and set `photo`), qualifications, experience
- `fees.js`: session fees and package prices
- `services.js`: service text (OT and physician names to be added)
- `resources.js`: articles and FAQs (to be reviewed by the clinicians)
- `strings.js`: all interface text in English and Urdu, including the concession policy

## Forms

There is no backend yet. The booking and concession forms check what's entered and show a confirmation. The booking confirmation also lets parents send their request to the clinic on WhatsApp. The contact form opens WhatsApp with the message already filled in.

To make the forms send data somewhere (for example Formspree, an email service or your own API), edit `src/lib/submit.js`.

## Deployment

`npm run build` produces a static site you can host on Netlify, Vercel, GitHub Pages or any web host. Because the site uses client-side routing, every path has to serve `index.html`. On Netlify, add a `_redirects` file containing `/* /index.html 200`. Vercel handles this automatically for Vite projects.
