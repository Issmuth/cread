# Cread

A social reading companion. Read a few pages a day to keep a streak, race friends to the end of the same
book, read along with a club, answer checkpoint questions as you go, and keep a shelf of beautiful books
that comes alive at night.

This repository is the Android/iOS app (Expo + React Native). The server it talks to lives in
[cread-backend](https://github.com/Issmuth/cread-backend).

## Try it (Android)

Cread runs on **Android only** for now. Pick either option. Both install the same build (1.0.0).

### Option A: Play Store (closed testing)
1. Join the Google Group **[Cread testers](https://groups.google.com/g/cread-testers)** with the Google account your phone uses (tap **Join group**).
2. Open the opt-in link **https://play.google.com/apps/testing/com.issmuth.cread** and tap **Become a tester**.
3. Tap **download it on Google Play** and install Cread. If Play says the app isn't available, wait a few minutes after joining the group and try again.

### Option B: Download the APK
1. On your phone, download **[cread-1.0.0.apk](https://github.com/Issmuth/cread/releases/download/judge-v1.0.0/cread-1.0.0.apk)** (146 MB, [release page](https://github.com/Issmuth/cread/releases/tag/judge-v1.0.0)).
2. Open the downloaded file. If Android asks, allow installs from this source (your browser or Files app), then tap **Install**.
3. If Google Play Protect warns about an unknown app, tap **More details → Install anyway**. This warning appears because the app was not installed through the Play Store.

### Then
Open Cread and **Sign in with Google**, create an account, or tap **Explore the demo** to use a ready-made
reader with a streak, friends, clubs and a race in progress.

The first launch after a quiet spell can take up to a minute while the server wakes up.

## What's inside

| Area | What it does |
| --- | --- |
| Today | Daily goal, streak, XP and quests |
| Reader | Paginated books, checkpoints at key moments, notes, a dictionary, read-aloud, focus veil, dyslexia-friendly fonts |
| Compete | Reading races on a shared track, a weekly global leaderboard, the weekly hunt for hidden lines |
| Clubs and friends | Shared reading, chapter notes, book exchanges and swaps, chat |
| Library | A procedurally laid-out shelf, wax seals for milestones, and a "spooky" night theme with candles, cobwebs and dripping wax |

Reduced motion is respected everywhere: the system setting and an in-app calm mode both stop ambient
animation.

## How it's built

- **Expo SDK 58**, React Native 0.88, **Expo Router** (file-based routes in `src/app/`)
- **React Native Skia** and Reanimated for the shelf, liquid and candle effects (worklets on the UI thread)
- **TanStack Query** for server data, **Zustand** for local state, **expo-sqlite** for offline reading
- **Pure engines** in `src/engines/` hold the rules (streaks, checkpoints, pagination, race gating, book art).
  They have no React or network code, so the backend imports the same files instead of re-implementing them.
- **22 typed repository interfaces** (`src/data/`) are the app's only door to server data. In development
  they can be served by an in-app mock backend; release builds use a generic HTTP adapter that calls
  `POST /rpc/:repo/:method` on the backend, with live updates over `/live` (WebSocket, SSE fallback).

| Folder | Contents |
| --- | --- |
| `src/app/` | Routes (screens are composed in `src/screens/`) |
| `src/components/` | Shared UI |
| `src/engines/` | Pure, tested rule and layout code shared with the backend |
| `src/data/` | Repository interfaces, the HTTP adapter and the mock backend |
| `src/theme/`, `src/copy/` | Design tokens (day and spooky) and every string |
| `scripts/` | Asset pipelines: tokens, icons, seals, book texts, spines cut from photos |

## Development

```bash
npm install
npx expo run:android      # a development build (Skia and other native modules need one; Expo Go won't do)
```

By default the app talks to Staging (`https://cread-staging.onrender.com`). Set these in `.env.local`:

| Variable | Purpose |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | Another backend, e.g. one on your machine |
| `EXPO_PUBLIC_CORE_COMMIT` | The shared-core commit the backend accepts (it answers `426` to any other) |
| `EXPO_PUBLIC_BACKEND=mock` | Development only: use the in-app mock backend, no server needed |

### Checks

```bash
npx tsc --noEmit   # typecheck (strict)
npx expo lint      # lint
npm test           # Jest, single run
```

### Release builds

Android builds are signed with the upload key and built locally (`./gradlew bundleRelease` for Play,
`assembleRelease` for the APK). The steps are in `.kiro/specs/judge-release/tasks.md`.
