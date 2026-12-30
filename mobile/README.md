# Second Home – Mobile app (Flutter)

Android and iOS app for Second Home Autism Center, with the same content as the website, in **English and اردو**. Urdu switches the whole app to right-to-left.

## Screens

| Tab | What's in it |
| --- | --- |
| Home | Intro, services, how it works, lead clinician, concession and online cards, articles, contact |
| Services | All 10 services; each opens a detail page with **Book now** |
| Book | Booking form: service, clinician, clinic/online, date, time, child and parent details, WhatsApp/SMS |
| Contact | Address (opens maps), hours, phone, email, quick WhatsApp message |
| More | Team, Fees & packages, Online sessions, Parent resources (articles + FAQs), Fee concession, language |

## Content

Text and data come from the website (`../web/src/data/`) through `assets/data/content.json`.
After changing the website data, run this from the repo root:

```bash
node mobile/tool/export_content.mjs
```

A few strings only the app uses are in `lib/app_state.dart` (`_appStrings`). Second Home should review their Urdu wording.

## Forms (until the Firebase backend is ready)

The booking and concession forms open WhatsApp with the details already filled in, addressed to the clinic's
number. The family then taps send. Nothing is stored in the app. Once `../backend` is connected, the forms
should also save to Firestore (`bookings`, `concessions`).

## Logo and app icon

`assets/images/logo_icon.png` (app header) and `assets/images/logo_badge.png` (More tab) are rendered from the
SVG logos in `../web/public/`. The Android and iOS launcher icons use the same mark on white.
On Android launchers that crop icons to a circle, the ends of the roof may be trimmed slightly.

## Run and build

```bash
flutter pub get
flutter run                  # on a connected phone or emulator
flutter test
flutter build apk --release  # Android APK in build/app/outputs/flutter-apk/
flutter build appbundle      # for Google Play
flutter build ios            # needs a Mac with Xcode
```

## Before publishing

- Release signing for Android (`android/app/build.gradle.kts` currently signs with the debug key).
- Application ID is `com.secondhome.second_home`. Change it before the first store upload if you want a different one.
- Fonts (Fredoka, Nunito, Noto Nastaliq Urdu) are downloaded on first launch. Bundle them in `assets/fonts` if the app must work offline on first launch.
