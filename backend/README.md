# Second Home – Backend (Firebase)

Firebase project shared by the website (`../web`) and the mobile app (`../mobile`).

What is here so far:

| File | Purpose |
| --- | --- |
| `firebase.json` | Firebase CLI config (Firestore, Storage, local emulators) |
| `.firebaserc` | Which Firebase project to deploy to (replace `YOUR_FIREBASE_PROJECT_ID`) |
| `firestore.rules` | Who can read/write data: families can only *create* requests, staff can read them |
| `storage.rules` | Concession supporting documents (PDF/JPG/PNG, max 5 MB), staff-only reads |

## Data

| Collection | Written by | Fields |
| --- | --- | --- |
| `bookings` | Book form (web + app) | reference, service, clinician, mode (`clinic`/`online`), date, time, childName, childAge, parentName, phone, confirmVia (`whatsapp`/`sms`), notes, language, source (`web`/`app`), createdAt, status (`new`) |
| `concessions` | Fee concession form | childName, childAge, parentName, phone, service, reasonType, reason, consent, documentPath, language, source, createdAt, status (`new`) |

Staff are signed-in users with the custom claim `{ staff: true }`.

## Set up

Firebase project: **second-home-autism** (already set in `.firebaserc`). The website connects in
`web/src/lib/firebase.js`, and its forms save through `web/src/lib/submit.js`.

```bash
npm install
npm test                 # checks the security rules in the local emulator (18 checks)
npm run deploy:rules     # publish firestore.rules and storage.rules to the live project
```

The Firestore emulator uses port 8181, because 8080 is taken on this machine.

## Still to do

- Turn on Firebase Storage in the console if it isn't on yet (needed for concession documents).
- Add App Check (reCAPTCHA) so only the real website and app can write requests.
- Connect the mobile app with FlutterFire (it currently sends requests through WhatsApp).
- Cloud Functions (`firebase init functions`) for notifying the clinic about new requests.
- A staff view for reviewing bookings and concessions.
