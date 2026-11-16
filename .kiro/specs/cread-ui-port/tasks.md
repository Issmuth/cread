# Implementation Plan: cread-ui-port

## Overview

The plan ports the `design/` prototype into the Expo SDK 58 app in TypeScript. It builds bottom-up: foundation, pure engines (the property-test targets), theme and copy, the data layer with the Mock_Backend, build scripts and assets, shared components, navigation, spooky effects, then the screens in groups, then integration and tests. Every task ends wired into the previous ones.

Notes for every task:
- Add packages with `npx expo install`, and read the v58 docs (`https://docs.expo.dev/versions/v58.0.0/`) before writing code that touches an Expo module.
- Engines under `src/engines/` import no React Native code. Worklet functions carry the `'worklet'` directive and stay callable from Jest.
- Copy_Table entries are split into one file per screen group under `src/copy/entries/`. Each screen task adds its own file, so tasks never edit the same copy file.
- Every user-facing string comes from the Copy_Table and every colour, font, shadow and gradient from the Theme_System.
- Run `npx tsc --noEmit` and `npx expo lint` before a task is marked done.

## Tasks

- [x] 1. Project foundation
  - [x] 1.1 Remove the Starter_Template and create the Cread folder layout
    - Delete the starter files and demo images listed in 1.1, and strip the retained files of template code (1.8)
    - Create `src/screens`, `src/components`, `src/theme`, `src/copy/entries`, `src/engines`, `src/domain`, `src/data`, `src/query`, `src/state`, `src/device`, `src/books`, `src/gallery` and `scripts/`
    - Keep only route and layout files in `src/app/`
    - _Requirements: 1.1, 1.2, 1.8_

  - [x] 1.2 Install dependencies and configure tooling
    - Install Skia, `react-native-svg`, TanStack Query, Zustand and `expo-sqlite` (run `npx expo install expo-sqlite`; its `expo-sqlite/kv-store` is the app's key-value storage), plus the Expo device modules (`expo-image-picker`, `expo-image-manipulator`, `expo-file-system`, `expo-camera`, `expo-clipboard`, `expo-speech`, optional `expo-notifications`)
    - Install `jest-expo`, `@testing-library/react-native` and `fast-check` as dev dependencies, and add a single-run `test` script
    - Set `strict` in `tsconfig.json`, commit an ESLint config (with a rule against JSX string literals in screens and components), and list `ios/` and `android/` in `.gitignore`
    - Add Jest setup that mocks Skia, camera, image picker, speech and clipboard, with the pinned clock and in-memory storage
    - _Requirements: 1.3, 1.4, 1.5, 1.6, 1.7, 1.9, 1.10, 81.1, 81.3, 81.4_

  - [x] 1.3 Configure `app.json` and branding
    - Set the name "Cread", scheme `cread`, portrait orientation and `userInterfaceStyle: light`
    - Generate the wordmark icon, adaptive icon layers and favicon, and configure the paper-colour splash `#d8c8b2`
    - Enable the config plugins needed by the added modules
    - _Requirements: 2.1, 2.2, 2.3, 2.5, 1.11_

- [x] 2. Pure engines and formatters
  - [x] 2.1 Implement `rng`, `format` and crop-rectangle helpers
    - Port the `rng()` of `spooky.js` and `liquid.js` exactly
    - Implement `ordinal`, `relativeTime`, `isValidEmail`, the shelf plate range labels, `squareCropRect(w,h)` and `coverCropRect(w,h)`
    - _Requirements: 21.12, 21.13, 22.7, 27.1, 30.1, 32.7, 57.8_

  - [ ]* 2.2 Write property test for the email predicate
    - **Property 8: Valid_Email_Address predicate**
    - **Validates: Requirements 21.12, 21.13**

  - [ ]* 2.3 Write property test for ordinals and Relative_Time
    - **Property 9: Ordinals and Relative_Time**
    - **Validates: Requirements 27.1, 30.1**

  - [ ]* 2.4 Write property test for photo crop rectangles
    - **Property 10: Photo crop rectangles**
    - **Validates: Requirements 22.7, 57.8**

  - [x] 2.5 Implement the Spine_Colourist, Lab colour maths and Spine paint helpers
    - `labColour.ts`: `toLab`, `fromLab`, `labDistance`, `contrast`, `toHex`
    - `spineColourist.ts`: takes the 64 × 96 RGBA sample (the 4%–96% by 3%–97% window of the uncropped image, produced by a `PixelSource`), then 5-bit bins, Colour_Groups at Lab_Distance < 16, cloth and title choice, fallback and lightness adjustment, the "no colours" result
    - Define the `PixelSource` interface (returns the 64 × 96 sample for an image URI) in `src/engines/`, with no React Native import
    - `spineText.ts`: `deriveSpinePaint` (`tint()`) and `fitTitleSize` with an injected measurer
    - _Requirements: 14.4, 14.5, 14.11, 15.1, 15.2, 15.3, 15.4, 15.5, 15.6, 15.7, 15.10, 15.11_

  - [ ]* 2.6 Write property test for Spine paint derivation
    - **Property 4: Spine paint derivation**
    - **Validates: Requirements 14.4**

  - [ ]* 2.7 Write property test for Spine title fitting
    - **Property 5: Spine title fitting**
    - **Validates: Requirements 14.5, 14.11**

  - [ ]* 2.8 Write property test for Spine_Colourist result structure
    - **Property 6: Spine_Colourist result structure**
    - **Validates: Requirements 15.1, 15.2, 15.3, 15.4, 15.10, 15.11**

  - [ ]* 2.9 Write property test for Spine_Colourist contrast bound and determinism
    - **Property 7: Spine_Colourist contrast bound and determinism**
    - **Validates: Requirements 15.5, 15.6, 15.7**

  - [x] 2.10 Implement the streak engine and Candle state
    - `computeStreak`, `openMissedDay`, `spendFreeze`, `buyFreeze`, longest-streak tracking and `friendStreak`
    - `candleState(streakInfo, now)` giving wax percentage and lit state
    - _Requirements: 12.2, 12.3, 12.4, 12.9, 28.1, 28.2, 28.3, 28.4, 28.5, 28.6, 28.7, 28.8_

  - [ ]* 2.11 Write property test for streak value
    - **Property 11: Streak value**
    - **Validates: Requirements 28.1, 28.2**

  - [ ]* 2.12 Write property test for Open_Missed_Day and Freeze rules
    - **Property 12: Open_Missed_Day and Freeze rules**
    - **Validates: Requirements 28.3, 28.4, 28.6**

  - [ ]* 2.13 Write property test for longest streak and Freeze purchase
    - **Property 13: Longest streak never falls, and Freeze purchase**
    - **Validates: Requirements 28.5, 28.7, 28.8**

  - [ ]* 2.14 Write property test for Candle wax percentage
    - **Property 14: Candle wax percentage**
    - **Validates: Requirements 12.2**

  - [x] 2.15 Implement the Shelf_Layout engine
    - `deal(books, plankWidth, view)` with the pile and lean rules, Covers view and the three sort orders
    - _Requirements: 32.2, 32.3, 32.4, 32.5, 32.6_

  - [ ]* 2.16 Write property test for Shelf_Layout placement
    - **Property 15: Shelf_Layout places every book once**
    - **Validates: Requirements 32.2, 32.3, 32.4, 32.5**

  - [ ]* 2.17 Write property test for sort orders
    - **Property 16: Sort orders**
    - **Validates: Requirements 32.6**

  - [x] 2.18 Implement the text pipeline core, pagination and book search engines
    - `stripGutenberg`, `splitParagraphs`, `findHeadings`
    - `canonicalise(text, P)` and `screenPages(text, fit)` with an injected `TextMeasurer`, `pageContaining`, and the 3-page prefetch window
    - `bookSearch.search(book, q, furthest)` with the locked count
    - _Requirements: 35.3, 35.4, 35.5, 36.1, 36.2, 36.3, 36.4, 36.5, 36.6, 36.8, 39.5, 39.6, 39.7_

  - [ ]* 2.19 Write property test for the Text_Pipeline round trip
    - **Property 17: Text_Pipeline round trip**
    - **Validates: Requirements 35.3, 35.5**

  - [ ]* 2.20 Write property test for Canonical_Pages
    - **Property 18: Canonical_Pages partition the text**
    - **Validates: Requirements 36.1, 36.2**

  - [ ]* 2.21 Write property test for Screen_Pages
    - **Property 19: Screen_Pages round trip and fit**
    - **Validates: Requirements 36.3, 36.4, 36.5**

  - [ ]* 2.22 Write property test for position retention
    - **Property 20: Position survives re-pagination**
    - **Validates: Requirements 36.6**

  - [ ]* 2.23 Write property test for book search
    - **Property 21: Book search split**
    - **Validates: Requirements 39.5, 39.6, 39.7**

  - [x] 2.24 Implement the Checkpoint_Engine and race gating
    - `placeCheckpoints(P)`, deterministic `makeQuestion`, `verifyQuestion`, `racePosition`
    - _Requirements: 41.1, 41.2, 41.3, 41.4, 41.5, 41.8, 41.9, 44.4_

  - [ ]* 2.25 Write property test for Checkpoint placement
    - **Property 22: Checkpoint placement**
    - **Validates: Requirements 41.1, 41.2**

  - [ ]* 2.26 Write property test for generated questions
    - **Property 23: Generated questions are sound and deterministic**
    - **Validates: Requirements 41.3, 41.4, 41.5**

  - [ ]* 2.27 Write property test for Race_Position gating
    - **Property 24: Race_Position gating**
    - **Validates: Requirements 41.8, 41.9**

  - [ ]* 2.28 Write property test for written question verification
    - **Property 25: Written question verification**
    - **Validates: Requirements 44.4**

  - [x] 2.29 Implement the Word_Scheduler and note visibility engines
    - `nextDue(rating, today)` and `partitionNotes(notes, reader)`
    - _Requirements: 46.1, 46.2, 46.3, 51.6, 51.7_

  - [ ]* 2.30 Write property test for Word_Scheduler dates
    - **Property 26: Word_Scheduler dates**
    - **Validates: Requirements 46.1, 46.2, 46.3**

  - [ ]* 2.31 Write property test for note counting
    - **Property 27: Notes are counted exactly once**
    - **Validates: Requirements 51.6, 51.7**

  - [x] 2.32 Implement the Exchange_Rules reducer
    - Pure `apply(state, action, now)` for ask, withdraw, answer, handover and tick, plus the invariant checker
    - Emit lapse events for inbox items
    - _Requirements: 58.5, 58.7, 58.8, 58.9, 58.10, 58.11, 58.12, 58.13, 59.11, 59.12_

  - [ ]* 2.33 Write property test for the Exchange_Rules invariant
    - **Property 28: Exchange_Rules invariant**
    - **Validates: Requirements 58.5, 58.7, 58.8, 58.9, 58.10, 58.11, 58.12**

  - [ ]* 2.34 Write property test for swap handover and lapse
    - **Property 29: Swap handover and lapse**
    - **Validates: Requirements 59.11, 59.12**

  - [x] 2.35 Implement the Rarity_Gate and the Liquid_Sim
    - `createGate` and `ask(kind, p, quietMin, quietMax)` as one app-wide instance
    - Liquid_Sim ported from `liquid.js` SIM: constants, `stepDrip` phases, drops, wax runs, `hurry`, `restDrips`, sub-stepping at 0.034 s capped at 0.3 s, `'worklet'` directives
    - _Requirements: 67.9, 67.10, 69.1, 69.2, 69.3, 69.4, 69.5, 69.6, 69.7, 69.8, 69.9, 69.10_

  - [ ]* 2.36 Write property test for Rarity_Gate quiet spells
    - **Property 30: Rarity_Gate quiet spells**
    - **Validates: Requirements 67.9, 67.10**

  - [ ]* 2.37 Write property test for Liquid_Sim drip and drop invariants
    - **Property 31: Liquid_Sim drip and drop invariants**
    - **Validates: Requirements 69.3, 69.4, 69.6, 69.7**

  - [ ]* 2.38 Write property test for Liquid_Sim wax invariants
    - **Property 32: Liquid_Sim wax invariants**
    - **Validates: Requirements 69.5**

  - [x] 2.39 Port the spooky art generators
    - TypeScript ports of `cornerWeb()`, `drape()`, `spider()` and `moon()` using the exact `rng()` sequence
    - _Requirements: 7.6, 66.3, 66.4_

  - [ ]* 2.40 Write property test for spooky art generators
    - **Property 3: Spooky art generators are deterministic and well formed**
    - **Validates: Requirements 7.6, 66.4**

- [x] 3. Theme, copy and fonts
  - [x] 3.1 Define the token sets and font resolver
    - `Tokens` type, `dayTokens` and `spookyTokens` (spooky spreads day plus overrides) covering colours, fonts, text styles, shadows, gradients, sizes and the 2.0 font scale
    - `resolveFont(family, weight, style)` with CSS matching over the bundled weights
    - Add the Spooky_Theme text overrides (Cinzel display, wordmark, size overrides)
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.9, 3.10, 6.2, 6.4, 6.5, 6.6, 6.8, 6.9_

  - [ ]* 3.2 Write property test for font weight matching
    - **Property 2: Font weight matching follows CSS rules**
    - **Validates: Requirements 6.9**

  - [x] 3.3 Build the ThemeProvider, theme application and system bars
    - ThemeProvider reading the persisted theme store, `useTokens`, `ThemedText` with scale cap, `useMotionPolicy` (in-app setting or OS reduce-motion)
    - `applyTheme(name)` that sets Paper to Night or Aged and saves the theme, and a `useSystemBars` hook for status and Android navigation bar content colour
    - _Requirements: 2.5, 2.6, 2.10, 3.6, 3.7, 3.8, 4.3, 4.8, 4.9, 71.1, 73.2_

  - [x] 3.4 Build the Copy_Table and lookup
    - Typed entry map merged from `src/copy/entries/*.ts`, `lookup(key, theme, params)`, placeholder checks
    - Add the entries for the 36 `data-spooky` pairs and the 3 `app.js` night wordings, and shared error lines with `errorCopy(code, context)`
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.8, 5.9, 10.11_

  - [ ]* 3.5 Write property test for copy lookup
    - **Property 1: Copy lookup chooses the right wording and fills placeholders**
    - **Validates: Requirements 5.2, 5.3, 5.4, 5.8, 5.9**

  - [x] 3.6 Implement the Font_Loader
    - Register the 18 Prototype Font_Faces, Literata Italic and the typewriter family, each under its own name
    - 5 s timeout, fallback to the platform font, one warning per failed face
    - _Requirements: 6.1, 6.2, 6.3, 6.7, 6.10_

- [x] 4. Data layer, local stores and Mock_Backend
  - [x] 4.1 Define the domain types
    - One RN-free module under `src/domain/` for the types in the design (sessions, cards, books, reading, streaks, checkpoints, notes, paper books, swaps, inbox and the rest)
    - _Requirements: 74.2_

  - [x] 4.2 Implement the KeyValueStore and persisted Zustand stores
    - `KeyValueStore` interface with an `expo-sqlite/kv-store` implementation and an in-memory one for tests
    - Stores `session`, `onboarding`, `theme`, `aids`, `access` and `ui` with `{version, state}` envelopes, migrations, default fallback with a logged error, and hydration gating
    - _Requirements: 78.1, 78.2, 78.3, 78.4, 78.5_

  - [ ]* 4.3 Write property test for store round trip and migration
    - **Property 33: Local_Store round trip and migration**
    - **Validates: Requirements 78.3, 78.4, 78.6**

  - [x] 4.4 Define the repository interfaces and errors
    - One interface per area listed in the design, `RepoError` with codes, and the contract-suite helper `describeRepoContract`
    - _Requirements: 74.1, 74.3, 83.6_

  - [x] 4.5 Build the Mock_Clock, latency and persistence wrappers
    - Pinned (Demo_Date) and live modes, random delay and failure share, in-memory graph persisted through the `KeyValueStore` (`expo-sqlite/kv-store`) after each change and loaded on launch
    - _Requirements: 76.1, 76.2, 76.3, 76.4, 76.5_

  - [x] 4.6 Write the seed modules
    - One typed module per Prototype table with a header naming its source, seeds as offsets from the clock, and the year-on seed of 36 books
    - Seed the streak history, inbox, feed, races, league, clubs, notes, words, paper shelves, swap no. 0007 and chat
    - _Requirements: 77.1, 77.2, 77.3, 77.4, 77.5, 77.6, 28.18, 30.2, 30.8, 41.7_

  - [x] 4.7 Implement the Mock_Backend repositories and registry
    - Implement every interface using the engines, the Exchange_Rules, note visibility, Checkpoint gating, Freeze purchase, name check, credentials, simulated providers, chat simulation and place search
    - Create `registry.ts` choosing the mock implementations at start-up, with no mock import allowed from screens
    - _Requirements: 21.7, 21.14, 22.4, 28.7, 41.8, 41.9, 51.6, 58.13, 60.5, 60.12, 60.14, 62.5, 63.7, 74.4, 74.5, 76.6, 76.7, 76.8, 76.9, 80.5_

  - [x] 4.8 Build the Query_Layer
    - Typed query-key module, query and mutation hooks, the mutation-to-keys invalidation table, optimistic kudos, and the `QuerySection` loading and failure states
    - _Requirements: 74.5, 74.6, 74.7, 74.8, 74.9, 75.1, 75.2, 75.3, 75.4, 75.5, 75.6, 75.7_

  - [ ]* 4.9 Write repository contract tests
    - Run `describeRepoContract` for each interface against the Mock_Backend with 0 ms latency
    - _Requirements: 83.6, 76.2_

- [ ] 5. Build scripts and assets
  - [x] 5.1 Write the Texture_Baker script
    - Headless Chrome renders the 12 textures and 1,152 seal images at CSS size times scale, with fog masks, a verify mode for tolerance and seam checks, temp-folder output and a named-error failure mode
    - Add one package script to run it and commit the output
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.6, 8.8, 8.9, 8.10_

  - [ ] 5.2 Write the Text_Pipeline script and generate the bundled books
    - Add the Gutenberg source files, write `scripts/build-books.ts`, and emit per-book JSON under `src/books/generated/` for the 10 required books
    - Fail on a page-length band or round-trip violation
    - _Requirements: 35.1, 35.2, 35.3, 35.4, 35.5, 35.6, 36.1_

  - [ ] 5.3 Generate the Icon_Set and Vector_Art modules
    - Generate the 43 typed icon components from the symbol sheet, with a union type of names, and the Vector_Art modules (skull, bookend, bat, room arch art, signatures, Ornaments)
    - _Requirements: 7.1, 7.3, 7.7_

  - [ ] 5.4 Add fonts, cover images and portraits
    - Copy the font files and the cover images from `design/img/`, excluding `shelf skull.jpg` and `kafka.png`, and add author portraits (`dostoevsky.png`)
    - _Requirements: 6.1, 6.2, 8.7, 35.7, 35.8_

  - [ ]* 5.5 Write the Spine_Colourist cover corpus test
    - Decode the 47 covers with a dev-only decoder and assert at least 43 are within Lab_Distance 10 of the `BOOKS` colours
    - _Requirements: 15.8, 82.1_

- [ ] 6. Shared components
  - [ ] 6.1 Build the shared controls
    - Button variants and sizes, IconButton, TextLink, Field, PasswordField, SearchField, Segmented, Options, ToggleRow, Switch, PickChip, Stepper, SettingRow, ListRow, Stats, Pips, Eyebrow, BlockHead, OrDivider and StepBar
    - Press feedback by transform, 44 pt touch areas, disabled looks and Larger buttons sizes
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 9.9, 9.10, 9.11, 9.12, 73.1_

  - [ ] 6.2 Implement the Done_Control and Confirm_Control hook
    - `useDoneAction` state machine (Idle, Armed, Pending, Done, Failed), ignore presses while pending or done, reset on close, error line and Armed announcement
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.7, 10.8, 10.9, 10.10, 10.11, 72.7_

  - [ ] 6.3 Build the BottomSheet and sheet registry
    - Slide animation with the Prototype curve, outside-tap close, keyboard avoidance, focus handling, accessibility labels, Android back integration through a registry
    - _Requirements: 16.10, 18.1, 18.2, 18.3, 18.4, 18.5, 18.6, 18.7, 18.8, 18.9_

  - [ ] 6.4 Build the screen frame, Status_Fade and Tab_Bar
    - Frame backgrounds and `--tex` tiling, dark-screen variants, Status_Fade, scroll area with safe-area padding rules, Tab_Bar and message-composer positioning, system bar publishing
    - _Requirements: 2.6, 2.7, 2.10, 8.5, 16.3, 16.4, 19.1, 19.2, 19.3, 19.4, 19.5, 19.6, 19.7, 19.8, 19.9_

  - [ ] 6.5 Build the shelf objects
    - Niche (scroll, snap, edge shades), Ledge, BrassPlate, Spine (bindings, ornaments, lean, finished and open markers), Faceout with bookmark tab, AddSlot, WelcomeAlcove and the catalogue Cabinet and Drawer
    - Use `useDoneAction`-free presses and the baked texture tiles
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7, 13.8, 13.9, 13.10, 13.11, 14.1, 14.2, 14.3, 14.6, 14.7, 14.9, 14.10_

  - [ ] 6.6 Build the card and status objects
    - LibraryCard, Stamp, Wax_Seal (lit and unpressed), Candle, Track with pins, GoalRing, Avatar and Face (colour or photo), and the stamp thump animation
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 12.1, 12.5, 12.6, 12.7, 22.10, 27.11_

  - [ ] 6.7 Build the Icon and Vector_Art components
    - `Icon` with size from context and theme colour, hidden from screen readers, plus the Vector_Art components
    - _Requirements: 7.2, 7.4, 7.5_

  - [ ]* 6.8 Write unit tests for controls and Done/Confirm behaviour
    - Done_State, double press, failure return, Armed reset on close, and the six Confirm_Controls by id
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.8, 10.9, 83.3_

- [ ] 7. Navigation
  - [ ] 7.1 Create the Expo Router tree
    - Root layout, onboarding group, tabs group with four nested stacks, full-screen group and one route file per screen rendering a component from `src/screens/`
    - Typed routes and the `BACK_TARGET` table from the Flow_Map
    - _Requirements: 16.1, 16.2, 16.5, 16.6, 16.7_

  - [ ] 7.2 Implement history, back handling, launch and gating
    - `useOpen` history mirror with same-subject `dismissTo`, `useBack`, Android back fallbacks, history clear on session change
    - Root layout gating (fonts, stores, first queries, 5 s splash cap), first-screen choice, the Lapsed_Screen launch check, and mount of the theme transition veil
    - _Requirements: 2.4, 2.8, 2.9, 16.8, 16.9, 16.10, 16.11, 16.12, 16.13, 16.14, 17.9, 28.15_

  - [ ]* 7.3 Write navigation tests
    - History dedupe, history clear, launch screen choice, back fallbacks, Tab_Bar on exactly 19 screens
    - _Requirements: 16.3, 16.5, 16.8, 16.9, 16.11, 16.12, 16.13, 16.14_

- [ ] 8. Spooky layer and Liquid_Renderer
  - [ ] 8.1 Build the SpookyLayer
    - Webs layer drawn once as a Skia picture, haunt layer with fog image, dust under one Skia mask, vignette, seeded per screen, focus and app-state gating, and mount it in the screen frame
    - _Requirements: 66.1, 66.2, 66.3, 66.4, 66.5, 66.6, 66.7, 66.8, 66.9, 66.10, 66.11, 66.12, 8.9_

  - [ ] 8.2 Build the Liquid_Renderer
    - Ported `BLOOD_FS` and `WAX_FS` RuntimeEffect shaders, frame callback stepping the sim on the UI thread through shared values, visibility and focus gating, rest-pose caching, quality lowering, plain-look fallback, web fallback
    - _Requirements: 70.1, 70.2, 70.3, 70.4, 70.5, 70.6, 70.7, 70.8, 70.9, 70.10, 70.11, 70.12, 70.13, 70.14, 70.15, 71.5_

  - [ ] 8.3 Build the theme transition veils and bats
    - Nightfall and dawn veils with their timings, six bats, 640 and 330 ms apply points, input lock during transition, and Motion_Policy bypass
    - _Requirements: 4.4, 4.5, 4.6, 4.7, 4.10, 4.11_

  - [ ] 8.4 Build the spiders and occasional effects
    - Four spider kinds, dangler, crawler and sitter behaviour, `WANTS` placement, hatchlings and dust puffs, Rarity_Gate triggers, Gesture Handler touch observer that never claims touches, hidden under Motion_Policy
    - _Requirements: 67.1, 67.2, 67.3, 67.4, 67.5, 67.6, 67.7, 67.8, 67.11, 67.12, 67.13, 67.14, 67.15, 67.16, 71.2, 71.3_

  - [ ] 8.5 Build the spooky objects
    - Moon Goal_Ring, eye switches, blood buttons, plaster Niches with oak planks, bookend and skull, Candle smoke and gutter, glass-tube bars with blood grooves, and the blood run-in
    - Wire Liquid_Elements into Button, ProgressBar, Track and Candle
    - _Requirements: 68.1, 68.2, 68.3, 68.4, 68.5, 68.6, 68.7, 68.8, 71.4, 14.8_

- [ ] 9. Device services
  - [ ] 9.1 Implement the Device_Services wrappers
    - Photo pick and take, 192 px square and 240×360 cover crops, kept-photo save and delete, barcode scan, clipboard, speech and reminder scheduling
    - Add the Skia `PixelSource` adapter: decode the original uncropped JPEG, PNG or HEIC (downscaled where possible) and return the 64 × 96 sample for the Spine_Colourist; return the "no colours" result input when decoding fails
    - Ask permission at the moment of use and return a denied result
    - _Requirements: 15.12, 15.13, 22.7, 22.12, 22.13, 24.8, 24.9, 24.10, 57.3, 57.8, 80.1, 80.2, 80.3, 80.4, 80.5_

- [ ] 10. Screens
  - [ ] 10.1 Build the Welcome, Sign_Up and Log_In screens
    - Add the copy entries file for these screens
    - Welcome_Alcove and wordmark, the forms, hints and error lines, provider sign-in, and reset and link controls
    - _Requirements: 20.1, 20.2, 20.3, 20.4, 20.5, 21.1, 21.2, 21.3, 21.4, 21.5, 21.6, 21.7, 21.8, 21.9, 21.10, 21.11, 21.12, 21.13, 21.14_

  - [ ] 10.2 Build the onboarding setup screens and Edit_Mode
    - Card, Goal, Comfort, Room, Reminder and First_Book screens with their stores, name check states, face picker and photo, reminder scheduling and permission denial
    - Edit_Mode copy and save targets
    - _Requirements: 22.1, 22.2, 22.3, 22.4, 22.5, 22.6, 22.8, 22.9, 22.11, 22.12, 22.13, 22.14, 23.1, 23.2, 23.3, 23.4, 23.5, 23.6, 23.7, 23.8, 23.9, 23.10, 23.11, 23.12, 24.1, 24.2, 24.3, 24.4, 24.5, 24.6, 24.7, 24.11, 25.1, 25.2, 25.3, 25.4, 25.5, 25.6, 25.7, 25.8, 26.1, 26.2, 26.3, 26.4, 26.5, 26.6, 26.7, 26.8_

  - [ ] 10.3 Build Today, Streak, Lapsed, Quests and Inbox
    - Today well, Goal_Ring, Race block, quests, feed with optimistic kudos, read-along and shelf blocks
    - Streak calendar, Freeze rows and purchase, Lapsed preview and spend, Quests hunt and month seal, Inbox rows with actions
    - _Requirements: 27.1, 27.2, 27.3, 27.4, 27.5, 27.6, 27.7, 27.8, 27.9, 27.10, 27.11, 27.12, 27.13, 28.9, 28.10, 28.11, 28.12, 28.13, 28.14, 28.16, 28.17, 29.1, 29.2, 29.3, 29.9, 30.1, 30.2, 30.3, 30.4, 30.5, 30.6, 30.7, 30.9, 12.8_

  - [ ] 10.4 Build Library, Shelf, Drawer and Book screens
    - Bookcases, catalogue cabinet, search, wrapped Shelf_Screen planks with sort and plates, Drawer cards with add-to-shelf, Book_Screen states and not-bundled line
    - _Requirements: 5.6, 5.7, 31.1, 31.2, 31.3, 31.4, 31.5, 31.6, 31.7, 31.8, 31.9, 32.1, 32.8, 32.9, 32.10, 33.1, 33.2, 33.3, 33.4, 34.1, 34.2, 34.3, 34.4, 34.5, 34.6, 34.7, 34.8, 34.9, 34.10, 34.11_

  - [ ] 10.5 Build the reading screens
    - Reader (page turn, footer, pace strip, position saving, Hunt_Mode, dictionary words, margin notes, line focus, read aloud), Reader_Menu, Book_Search, Contents and Aids screens
    - Dictionary_Sheet, hooking pagination to the layout and the 3-page prefetch, and chapter and book end navigation
    - _Requirements: 17.5, 17.6, 29.4, 29.5, 29.6, 29.7, 29.8, 29.10, 29.11, 29.12, 36.7, 37.1, 37.2, 37.3, 37.4, 37.5, 37.6, 37.7, 37.8, 37.9, 37.10, 37.11, 38.1, 38.2, 38.3, 38.4, 38.5, 38.6, 38.7, 39.1, 39.2, 39.3, 39.4, 39.8, 40.1, 40.2, 40.3, 40.4, 40.5, 40.6, 42.1, 42.2, 42.3, 42.4, 42.5, 42.6, 42.7, 42.8_

  - [ ] 10.6 Build Checkpoint, Write, Chapter_Done, Finished and Words screens
    - Visual-novel stage with answers and spooky effects, written-question flow with verification, Chapter_Done stats and Candle, Finished card with seal panel and note link, word review cards and list
    - _Requirements: 35.9, 43.1, 43.2, 43.3, 43.4, 43.5, 43.6, 43.7, 43.8, 44.1, 44.2, 44.3, 44.5, 44.6, 44.7, 44.8, 45.1, 45.2, 45.3, 45.4, 45.5, 45.6, 45.7, 45.8, 45.9, 45.10, 46.4, 46.5, 46.6, 46.7, 46.8_

  - [ ] 10.7 Build Races, New_Race, Race_End and League screens
    - Race wells with Tracks and standings, invitation rows, set-a-checkpoint panel, finished races, league block, race creation form, result screen and the full league ladder
    - _Requirements: 47.1, 47.2, 47.3, 47.4, 47.5, 48.1, 48.2, 48.3, 48.4, 48.5, 48.6, 48.7, 48.8, 49.1, 49.2, 49.3, 49.4, 49.5, 49.6, 49.7_

  - [ ] 10.8 Build the Club group screens
    - Club (with Club_Sheet), Note, Members, Find, New_Club, Read_Along and Friend screens with Friend_Sheet, nudges, note creation, club creation and the block flow
    - _Requirements: 50.1, 50.2, 50.3, 50.4, 50.5, 50.6, 50.7, 50.8, 51.1, 51.2, 51.3, 51.4, 51.5, 52.1, 52.2, 52.3, 52.4, 52.5, 53.1, 53.2, 53.3, 53.4, 53.5, 53.6, 53.7, 54.1, 54.2, 54.3, 55.1, 55.2, 55.3, 55.4, 55.5, 55.6_

  - [ ] 10.9 Build the Exchange group screens
    - Exchange with Own_Book_Sheet, Add_Paper (barcode, search), Add_Own (picture, live Spine coloured from the uncropped picked image through the Skia `PixelSource` as the Prototype does, while the 240×360 cover crop is still saved for the cover), Their_Shelf, Swap_Offer, Swap_Done (signatures, stamp, handovers) and Swap_Chat with Chat_Sheet and Meet_Sheet
    - _Requirements: 56.1, 56.2, 56.3, 56.4, 56.5, 56.6, 56.7, 56.8, 56.9, 57.1, 57.2, 57.4, 57.5, 57.6, 57.7, 57.8, 57.9, 57.10, 58.1, 58.2, 58.3, 58.4, 58.6, 59.1, 59.2, 59.3, 59.4, 59.5, 59.6, 59.7, 59.8, 59.9, 59.10, 60.1, 60.2, 60.3, 60.4, 60.6, 60.7, 60.8, 60.9, 60.10, 60.11, 60.13, 60.15, 60.16, 60.17, 60.18, 60.19, 15.12, 15.13_

  - [ ] 10.10 Build Profile, Friends, Seals, Settings, Places and Account screens
    - Profile card with photo change, Friends requests, Seals families and info panel, Settings blocks with store-backed and repository-backed toggles, Places, Account forms and Delete_Sheet
    - _Requirements: 61.1, 61.2, 61.3, 61.4, 61.5, 61.6, 62.1, 62.2, 62.3, 62.4, 63.1, 63.2, 63.3, 63.4, 63.5, 63.6, 64.1, 64.2, 64.3, 64.4, 64.5, 65.1, 65.2, 65.3, 65.4, 65.5, 65.6, 65.7, 65.8, 4.1, 4.2, 10.6_

- [ ] 11. Integration, gallery and test suites
  - [ ] 11.1 Build the Screen_Gallery
    - Dev-only route listing the 52 screens in the Prototype groups, theme picker, and switches for clock mode, year-on seed, failure share and reset
    - Lazy import so production leaves it out
    - _Requirements: 84.1, 84.2, 84.3, 84.4, 16.1_

  - [ ] 11.2 Complete accessibility, text size and Larger buttons
    - Audit labels, roles and states, live-region announcements, focus order, composite labels and decorative hiding across all screens
    - Verify text wrapping under the 2.0 scale and the Larger buttons sizes
    - _Requirements: 72.1, 72.2, 72.3, 72.4, 72.5, 72.6, 73.1, 73.2, 73.3, 73.4, 79.1, 79.3_

  - [ ] 11.3 Add the web fallbacks
    - Plain looks for Skia shaders, hidden controls for camera and speech, and a smoke check that every screen and link opens
    - _Requirements: 85.1, 85.2_

  - [ ]* 11.4 Write the screen render matrix test
    - Render all 52 screens in both themes against Seed_Data
    - _Requirements: 83.1, 77.3_

  - [ ]* 11.5 Write the Flow_Map control test table
    - A typed table of every Flow_Map control with its target, pressed in tests, including Back controls with and without history
    - _Requirements: 83.2, 17.1, 17.2, 17.3, 17.4, 17.7, 17.8_

  - [ ]* 11.6 Write form, flow-end and consistency tests
    - Sign-up, Card, Account and New_Race rules, Chapter_Done and Finished triggers, and cross-screen refresh after mutations
    - _Requirements: 83.4, 83.5, 75.1, 75.2, 75.6_

- [ ] 12. Checkpoint - Engines and data layer
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 13. Checkpoint - Components and navigation
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 14. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP.
- Each task references specific requirements for traceability.
- Property tests validate the 33 correctness properties in the design, each in its own test file with at least 100 runs.
- Unit and integration tests cover rendering, navigation and repository contracts.
- Visual fidelity is reviewed by the user through the Screen_Gallery. The frame-time check (70.16) is run by the user on their own physical iOS and Android devices.
- Task 5.2 requires the Gutenberg source files. Add them to the repository, since the pipeline reads only local files.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["1.3", "2.1", "2.5", "2.10", "2.15", "2.18", "2.29", "2.32", "2.35", "2.39", "3.1", "4.1", "4.2", "5.1", "5.3", "5.4"] },
    { "id": 2, "tasks": ["2.2", "2.3", "2.4", "2.6", "2.7", "2.8", "2.9", "2.11", "2.12", "2.13", "2.14", "2.16", "2.17", "2.19", "2.20", "2.21", "2.22", "2.23", "2.24", "2.30", "2.31", "2.33", "2.34", "2.36", "2.37", "2.38", "2.40", "3.2", "3.3", "3.4", "4.3", "4.4", "4.5", "5.2", "9.1"] },
    { "id": 3, "tasks": ["2.25", "2.26", "2.27", "2.28", "3.5", "3.6", "4.6", "5.5", "6.7"] },
    { "id": 4, "tasks": ["4.7", "6.1"] },
    { "id": 5, "tasks": ["4.8", "4.9", "6.2", "6.3", "6.4", "6.5", "6.6"] },
    { "id": 6, "tasks": ["6.8", "7.1", "8.1", "8.2", "8.3"] },
    { "id": 7, "tasks": ["7.2", "8.4", "8.5"] },
    { "id": 8, "tasks": ["7.3", "10.1", "10.2", "10.3", "10.4", "10.5", "10.6", "10.7", "10.8", "10.9", "10.10"] },
    { "id": 9, "tasks": ["11.1", "11.2"] },
    { "id": 10, "tasks": ["11.3"] },
    { "id": 11, "tasks": ["11.4", "11.5", "11.6"] }
  ]
}
```
