# Implementation Plan: judge-release

## Overview

Get Cread ready for the hackathon judges: one signed build, offered two ways. Judges either join a public
Google Group and install from the Play Store (closed testing track), or download the APK directly.
The app keeps talking to Staging on Render (`https://cread-staging.onrender.com`); no deployment changes.

Notes for every task:
- Sign every build with the upload keystore `credentials/android/cread-upload.jks` (alias `upload`, password in
  `credentials.json`). Never generate a new key: Play and every installed APK are tied to this one.
- Play needs an **AAB** (`bundleRelease`); the direct download is an **APK** (`assembleRelease`). Build both from
  the same commit and the same `versionCode`.
- After any `npx expo prebuild --clean`, write `android/local.properties` again with
  `cmake.dir=C:/Users/ismae/AppData/Local/Android/Sdk/cmake/3.31.6` (forward slashes). CMake 3.22.1 fails on
  Windows path length.
- Run `npx tsc --noEmit` and `npx expo lint` before marking a code task done.

## Tasks

- [x] 1. Sign-in works on the build
  - [x] 1.1 Google sign-in
    - Android OAuth clients for `com.issmuth.cread` in Cloud project `1034090667881`, with the debug SHA-1
      `5E:8F:16:06:…:F6:25` and the upload SHA-1 `94:63:A2:F6:…:3C:85`
    - Verified on the debug build (2026-12-01)
  - [ ] 1.2 Add a third Android OAuth client with Play's **app signing** SHA-1
    - Play Console → the app → Test and release → App integrity → App signing key certificate → SHA-1
    - Available only after the first AAB upload (task 5.3). Without it, Google sign-in fails for judges who install from Play
  - [x] 1.3 Email sign-in links and password resets

  
- [x] 2. Branding
  - [x] 2.1 App icon from `icon.jpg` (adaptive layers + monochrome)
  - [x] 2.2 Native splash + animated logo splash (`src/navigation/SplashOverlay.tsx`), verified on the phone

- [ ] 3. Judge-facing content on Staging
  - [x] 3.1 Replace the placeholder hunt clues ("Placeholder clue for hunt line N")
    - Staging's two `hunts` rows (2026-01-05 and 2027-04-12) now carry the app's real clues (`src/data/mock/seed/hunt.ts`,
      `scripts/generated/catalogue.json`), written 2026-12-01; line ids unchanged, so recorded finds are kept
    - The backend's `vendor/cread` still has the placeholders: a re-ingest before the next core pin would bring them back
  - [ ] 3.2 Check the demo account (`corvid@mail.example`) looks good: current book, streak, race, club, shelves
    - [x] Checked over the API: 15-day streak, 40 pages today in Crime and Punishment, 3 friends, 2 clubs, the crime race
      running with 4 readers, an invitation to a Pride race, 4 reading / 5 finished / 8 up next, paper shelf, seals
    - [ ] Two leftover test races in "waiting" (Pride inviting PixelPioneer, Crime inviting Quillon) show as pending
      invitations; delete them on Staging or leave them (`seed:demo -- --reset` would clear EVERY reader, not just the demo)
  - [ ] 3.3 Open every catalogue book a judge can reach; an unbundled one needs the book API. Fix or hide the ones that fail
    - Checked 2026-12-01: the 10 bundled books download; the other 54 answer 404 "This book has no published text" and the
      reader shows "This book's text is not in this build yet." (the demo's finished and up-next lists include some)
    - Their texts have no source here (no `scripts/books-src` file, no Gutenberg id); the admin portal is what adds them
    - [ ] Decide: add texts through the admin portal, hide books without a text, or leave the message as it is
  - [x] 3.4 Commit and push the uncommitted hunt change on `cread-backend` `main`
    - `009c7e2 fix(hunt): a find moves the hunt straight on to the next line`, pushed 2026-12-01 (570 tests pass); Render deploys it.
      `feat/admin-portal` left as it is

- [ ] 4. Build the release
  - [ ] 4.1 Commit the app work on `feat/backend-integration` (splash, icon, sign-in fixes) and tag it `judge-v1.0.0`
  - [ ] 4.2 Set the build's env: Staging URL, core commit `db0a0347…0021`, Google Web client ID, and the demo account
    (`EXPO_PUBLIC_DEMO_EMAIL` / `EXPO_PUBLIC_DEMO_PASSWORD`) so judges get "Explore the demo"
  - [ ] 4.3 Set `versionCode` 1, `versionName` 1.0.0 (every later upload needs a higher `versionCode`)
  - [ ] 4.4 Build a signed AAB and APK with the upload key, passing the signing in from the command line (the generated
    `build.gradle` signs release builds with the debug key):
    ```
    cd android
    gradlew bundleRelease assembleRelease ^
      -Pandroid.injected.signing.store.file=<abs path>/credentials/android/cread-upload.jks ^
      -Pandroid.injected.signing.store.password=<pw> ^
      -Pandroid.injected.signing.key.alias=upload ^
      -Pandroid.injected.signing.key.password=<pw>
    ```
    - Universal APK (all CPU types) so any judge's phone installs it; check its signature with
      `apksigner verify --print-certs` (SHA-1 must be `94:63:…`)
  - [ ] 4.5 Smoke test the APK on the phone (warn first: a sideloaded release has been removed by Play Protect before)
    - Cold start: native splash → animation → Today, no long hold
    - Google sign-in, Create a reader card, Explore the demo, log in with a password
    - Read a few pages, pass a checkpoint, offline reading, spooky theme switch
    - Leaderboard, races, a club, the hunt

- [ ] 5. Play Store closed testing
  - [ ] 5.1 Play Console developer account (one-time $25, identity check can take a few days, so start early)
  - [ ] 5.2 Create the app "Cread": app, free, package `com.issmuth.cread`
  - [ ] 5.3 Upload the AAB to a **Closed testing** track; turn on Play App Signing, then do task 1.2
  - [ ] 5.4 Testers: create a public Google Group (anyone can join), add it as the track's tester list, and copy the opt-in link
  - [ ] 5.5 App content (Policy → App content); every item is required before review:
    - Privacy policy URL (a simple hosted page: what is stored, Google sign-in, camera/photos, account deletion)
    - App access: "restricted", with the demo account email and password for the reviewers
    - Ads: none. Content rating questionnaire. Target audience (not for children). Data safety form
      (email, name, photos, reading activity; data deletion available in Settings)
  - [ ] 5.6 Store listing: short + full description, the 512 px icon (`assets/images/icon.png` resized), a 1024×500
    feature graphic, and at least 2 phone screenshots
  - [ ] 5.7 Send for review and wait for "Available to testers" (allow a few days)
  - [ ] 5.8 From a non-owner Google account: join the group, open the opt-in link, install from Play, sign in with Google

- [ ] 6. Direct APK download
  - [ ] 6.1 Upload the APK as a GitHub Release asset (or a Drive link set to "Anyone with the link")
  - [ ] 6.2 Install it on a second phone from that link, following the judge instructions word for word

- [ ] 7. Submission
  - [ ] 7.1 Judge instructions (README section and submission form):
    - Option A: join the Google Group → opt-in link → install from Play
    - Option B: download the APK → allow installs from this source → "Install anyway" if Play Protect warns
    - Sign in with Google, create an account, or tap "Explore the demo"
    - Android only. The first launch after a quiet spell can take up to a minute while the server wakes
  - [ ] 7.2 Open the app once shortly before judging so Staging is awake
  - [ ] 7.3 Back up `credentials/android/cread-upload.jks` and `credentials.json` off this PC

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "2.1", "2.2", "1.3", "3.1", "3.2", "3.3", "3.4", "5.1", "7.3"] },
    { "id": 1, "tasks": ["4.1", "5.2"] },
    { "id": 2, "tasks": ["4.2", "5.4", "5.5", "5.6"] },
    { "id": 3, "tasks": ["4.3"] },
    { "id": 4, "tasks": ["4.4"] },
    { "id": 5, "tasks": ["4.5"] },
    { "id": 6, "tasks": ["5.3", "6.1"] },
    { "id": 7, "tasks": ["1.2", "5.7", "6.2"] },
    { "id": 8, "tasks": ["5.8"] },
    { "id": 9, "tasks": ["7.1"] },
    { "id": 10, "tasks": ["7.2"] }
  ]
}
```
