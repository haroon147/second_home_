# Second Home – Staff app (Flutter)

The clinic's own app for **doctors** and the one **admin** (`admin@secondhome.com`). Parents use the website. It works with the Firebase project in `../backend`.

Anyone signing in is sent to the panel for their role (`users/{uid}.role`). Switched-off accounts and parent accounts are refused.

## Doctor panel

| Tab | What's in it |
| --- | --- |
| Today | Today's appointments, with counts of total, done and still to confirm |
| Requests | New bookings waiting to be confirmed (a badge shows how many) |
| Upcoming | Confirmed and pending bookings from tomorrow on |
| Past | Earlier bookings |

Opening a booking shows:

- The child, parent and phone, with Call and WhatsApp buttons (the WhatsApp message is filled in).
- **Patient history**: every booking made with the same phone number, marked *New patient* or *Returning patient*, with completed visits, no-shows and earlier staff notes.
- The **payment proof** for bank transfers, read from Firestore. Tap a picture to zoom; PDFs open in the phone's PDF viewer.
- Actions:
  - confirm, or "payment received – confirm" for bank transfers;
  - reject the payment proof, or decline the booking;
  - fee received at the clinic;
  - session done, or no-show;
  - cancel.
  
  Cancelling, declining or rejecting frees the time on the website.
- A staff note that only staff can see.

The profile button shows the doctor's timings and lets them add **leave days**. Parents cannot book those days.

## Admin panel

| Tab | What's in it |
| --- | --- |
| Dashboard | Total and this month's revenue (paid fees), registered parents, total bookings, today, waiting to confirm, payment proofs to check, concession requests, and bookings and revenue per doctor |
| Bookings | All bookings with filters (today, upcoming, each status, latest) and search; admin can act on any booking |
| Doctors | Add a doctor (creates their login), with profile, services, appointment length and weekly timings; also leave days, password reset and switching a doctor off |
| Manage | **Services and fees** (each service also has **Edit the text on the website**); **Website content** (articles, FAQs, fee packages); **Fill in missing website content**; **Clinic and payments** (pay at clinic or bank transfer on/off, bank details, how far ahead parents can book, phone, WhatsApp, address, opening hours); **Registered parents** with their bookings; **Doctor accounts** (switch doctor logins on or off); **Change my password**; **Concession requests** (approve or decline) |

Everything the admin changes shows on the website straight away.

## Notifications

On the free Firebase plan there are no push notifications from a server. Instead, the app watches for new bookings and shows a phone notification while it is open or in the background. The bell in the top bar lists bookings that arrived since the app was opened.

Getting alerts while the app is fully closed needs the Blaze plan with Cloud Functions and FCM.

## First run

1. Publish the rules (see `../backend/README.md`). Firebase Storage is not used; files are kept in Firestore.
2. Sign in as `admin@secondhome.com`. On the first sign-in the app copies all the website content from `assets/data/content.json` into Firestore: services and their texts, articles, FAQs, packages and contact details. Everything can then be edited in the app.
3. Fees start at 0 (the website had placeholders), so set them under **Manage → Services and fees**. Then add the doctors under **Doctors**.
4. Change the admin password under **Manage → Change my password**.

## Code

| Path | What |
| --- | --- |
| `lib/main.dart` | Firebase start-up and the role router (`AuthGate`) |
| `lib/data/models.dart` | Booking, Doctor, Service models; timings → time slots (`slotsFor`), formatting |
| `lib/data/repo.dart` | Every Firestore query and write, the dashboard totals, adding staff, first-run setup |
| `lib/notify.dart` | Local notifications and the new-booking watcher |
| `lib/ui.dart` | Shared widgets and error messages |
| `lib/screens/` | `login`, `doctor_home`, `booking_detail` (also the stored-file viewer), `admin_home`, `admin_doctors`, `admin_settings`, `admin_people`, `admin_content` (a general editor for website content) |

The website uses the same slot logic, in `web/src/lib/schedule.js`. Keep the two the same.

After changing the website's data, run `node mobile/tool/export_content.mjs` from the repo root. That refreshes `content.json`, which is only used for first-run setup and **Fill in missing website content**.

## Run and build

```bash
flutter pub get
flutter run                  # on a connected phone or emulator
flutter test                 # slot logic, formatting, login screen
flutter build apk --release  # Android APK in build/app/outputs/flutter-apk/
flutter build ios            # needs a Mac with Xcode
```

## Before publishing

- Release signing for Android: `android/app/build.gradle.kts` currently signs with the debug key.
- The app ID is `com.secondhome.second_home`.
- iOS: add the notification permission text and run `flutterfire configure` again if the bundle ID changes.
