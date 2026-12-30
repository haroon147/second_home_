# Second Home – Backend (Firebase)

One Firebase project, **second-home-autism**, shared by:

- the **website** (`../web`): parents book, pay and (optionally) create an account
- the **staff app** (`../mobile`): doctors manage their bookings; the admin runs the clinic

It runs on the free Spark plan: there are no Cloud Functions and no Firebase Storage. **Everything is stored in Firestore**, including uploaded files and all website content. Everything is protected by the security rules in this folder.

| File | Purpose |
| --- | --- |
| `firestore.rules` | Who can read and write what (see "Access" below) |
| `firestore.indexes.json` | Indexes the app's lists and dashboard need |
| `test/rules.test.mjs` | 72 checks of the rules, run in the local emulator |
| `firebase.json`, `.firebaserc` | Firebase CLI config |

## How a booking flows

1. The parent picks a service, a doctor (or "any"), a day and a free time on the website. Times come from the doctor's timings, minus the ones already taken.
2. They choose how to pay:
   - **Pay at the clinic**: `paymentStatus: unpaid`.
   - **Bank transfer**: they upload a screenshot or PDF, which is saved in Firestore as `uploads/pay_{bookingId}`, and `paymentStatus` becomes `submitted`.
3. The website writes the booking and claims its time in `slots/{doctorId}_{date}` in **one batch**. The rules refuse the batch if that time is already taken, so the same time can never be booked twice.
4. The doctor's app shows a notification and the booking appears under **Requests**. The doctor opens it and sees:
   - the patient history (all bookings with the same phone number), so returning patients stand out;
   - the payment proof;
   - buttons to confirm, reject, mark paid, mark completed or no-show, or cancel. Cancelling or rejecting frees the time again.
5. A parent who has an account sees the status in **My account** on the website.

Revenue is the sum of `fee` over bookings with `paymentStatus: verified`.

## Data

| Path | Who writes it | Main fields |
| --- | --- | --- |
| `config/clinic` | Admin | payAtClinic, bankTransfer, bank {bankName, accountTitle, accountNumber, iban, note}, bookingDaysAhead, phoneDisplay, phoneHref, whatsapp, email, address {en, ur}, mapQuery, hours [] |
| `users/{uid}` | Parent (own, role `patient`), admin (doctors) | role (`patient` or `doctor`), name, email, phone, active, createdAt. The admin has no document here |
| `doctors/{uid}` | Admin (doctor: own `offDates` only) | name, title, bio, services [slugs], schedule {mon: {start, end}, …}, slotMinutes, offDates [YYYY-MM-DD], active, order |
| `services/{slug}` | Admin | name {en, ur}, fee (number), unit {en, ur}, online, active, order, icon, color, and the website text: short, intro, who, offer [], session [] (each {en, ur}) |
| `slots/{doctorId}_{date}` | Booking batch (adds one time), staff (frees times) | doctorId, date, taken [HH:MM], lastBookingId |
| `bookings/{id}` | Website (create); the doctor or admin change status and payment | reference, patientUid, service, doctorId, doctorName, mode, date, time, childName, childAge, parentName, phone, confirmVia, notes, language, source, fee, paymentMethod (`clinic` or `bank`), paymentStatus (`unpaid`, `submitted`, `verified` or `rejected`), paymentProofPath, status (`pending`, `confirmed`, `completed`, `no_show`, `cancelled` or `rejected`), staffNote, createdAt |
| `concessions/{id}` | Website (create), admin (decision) | childName, childAge, parentName, phone, service, reasonType, reason, consent, documentPath (`uploads/con_{id}` or empty), patientUid, status (`new`, `approved` or `declined`), reviewNote |
| `uploads/{pay_bookingId or con_concessionId}` | Website (create only, never replaced) | kind (`payment` or `concession`), name, type (jpeg, png or pdf), size (max 5 MB), chunks |
| `uploads/{id}/chunks/{0-9}` | Website | data: the file as base64 text, up to 700,000 characters per chunk. Photos are shrunk before upload |
| `articles/{slug}` | Admin | title {en, ur}, excerpt, body {en, ur} (plain text: blank line between paragraphs, `## ` heading, `- ` list item), icon, color, readTime, service, active, order |
| `faqs/{id}` | Admin | q {en, ur}, a {en, ur}, active, order |
| `packages/{id}` | Admin | icon, name {en, ur}, price, features {en: [], ur: []}, featured, active, order |

## Accounts

| Who | How the account is made | Signs in to |
| --- | --- | --- |
| **Admin** (only one) | Fixed account `admin@secondhome.com`, already created in Firebase Authentication. The rules recognise it by its email, so no one else can become admin. Its password can be changed in the app (**Manage → Change my password**) | Staff app |
| **Doctors** (any number) | Added by the admin in the app (**Doctors → Add doctor**) | Staff app |
| **Parents** (any number) | Sign up on the website (**My account**), or book as a guest | Website |

## Access

- **Anyone** can read services, doctors and their timings, clinic settings, articles, FAQs, packages and booked times. Booked times contain no names.
- **Anyone** can create a booking, but only one that is valid:
  - the fee matches the service's current fee;
  - the doctor is active and offers the service;
  - the payment method is switched on;
  - the time was free.
- **Parents** read their own profile and their own bookings.
- **Doctors** read all bookings (needed for patient history), but change only their own.
- **Staff** can open payment proofs. Only the admin can see concession requests and their documents.
- **Admin** reads and changes everything.
- A switched-off doctor (`active: false`) loses all access straight away.

## Set up (once)

In the [Firebase console](https://console.firebase.google.com/project/second-home-autism):

1. **Authentication → Sign-in method → Email/Password** must be on (it is).
2. Publish the rules and indexes from this folder:
   ```bash
   npm install
   npm run deploy:rules
   ```
3. Install the staff app and sign in as `admin@secondhome.com`. The first time, the app copies all the website content into Firestore: services with their texts, articles, FAQs, packages and contact details.
4. In the app, go to **Manage**:
   - set the fees;
   - turn on the payment options and fill in the bank details;
   - then add the doctors with their timings under **Doctors**.

## Develop

```bash
npm test     # 72 rule checks in the local emulator
```

The Firestore emulator uses port 8181 because 8080 is taken on this machine.

## Not included (needs the paid Blaze plan or more work)

- Push notifications while the staff app is closed. That needs Cloud Functions with FCM. Today the app alerts staff while it is open or in the background.
- Automatic SMS or WhatsApp messages to parents. Staff send them from the booking screen with the WhatsApp button.
- App Check (reCAPTCHA), to stop scripted bookings from outside the website.
