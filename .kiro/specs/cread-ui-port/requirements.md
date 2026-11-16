# Requirements Document

## Introduction

Cread is a community reading app that turns reading public-domain classics into a daily habit shared with friends (see `README.md`). The `design/` folder holds a clickable HTML prototype of all 52 phone screens, a day theme and a spooky (night) theme, the visual effects, and a generated flow map (`design/flows.md`).

This feature ports that prototype, screen for screen, into the Expo React Native app in `cread/`. It covers the frontend only: every screen, both themes, the physical-object components, the spooky effects, every navigation path in the flow map, accessibility, and a typed data layer. All server-shaped data comes from typed repository interfaces backed by local mock implementations, so the backend (`cread-backend/`, a separate later spec) can replace the mocks without changing screens.

### Paths

- `cread/` is the root of this repository (the Expo app), so `cread/scripts/` and `cread/src/` are this repository's `scripts/` and `src/`.
- `design/...` (for example `design/flows.md`, `design/app.js`, `design/img/`) is the Prototype folder at `../design/` relative to this repository, opened as the `design (UI reference)` root of the workspace. The folder is not part of either git repository. A bare file name such as `index.html`, `app.css`, `app.js`, `spooky.css`, `spooky.js` or `liquid.js` also means the file in that folder.
- `README.md` is the product description at `../README.md`, beside the three folders.
- `cread-backend/` is the sibling backend repository at `../cread-backend/`, with its own `.kiro/` and its own specs.

### Scope decisions recorded from the user

- Platforms: iOS and Android must match the Prototype. Web runs as a development convenience with no design guarantee.
- Styling: plain React Native `StyleSheet` with a typed theme token set (colours, fonts, copy variants) provided through a theme context.
- Rendering: how the Prototype's textures, filters and effects are drawn on the phone.
  - Baked images: the Texture_Baker renders the Prototype's SVG `feTurbulence` textures in headless Chrome, the browser the Prototype was tuned in. Each tile is rendered at exactly its CSS tile size, because a resized tile shows a seam, and the Cread_App repeats it with React Native's image repeat mode. The fine-grain textures (`--grain`, `--grain-soft`, `--wood`, `--flow`) ship at 2x and 3x. The large, soft textures (`--tex`, `--plaster`, `--fog`) ship at 1x only, because noise PNGs compress badly and a 3x copy adds app size with no visible gain. The Wax_Seals are a lighting filter chain rather than noise, and are baked the same way, one image per seal design and wax colour (8.8).
  - Fog and dust: the floor fog's top-to-bottom fade is baked into the fog image, and the Checkpoint_Screen stage fog, which has its own vertical mask, gets its own baked image (8.9). Dust motes drift under a fixed diagonal light beam, so the beam mask stays a separate layer (66.11).
  - Skia: React Native Skia draws the liquid shaders ported from `design/liquid.js` (blood on buttons and progress bars, melting candles), the cobwebs and the dust mask. Skia's use was widened from the liquid shaders to the webs and the dust mask at review, and the dust mask uses Skia rather than adding `@react-native-masked-view/masked-view` because Skia is already a dependency. The cobwebs are drawn once per screen visit, not every frame (66.10). The Liquid_Sim steps on the UI thread in a Reanimated frame callback and passes its values to the shader uniforms through shared values, with no React render per frame (69.10, 70.13). The phone limits stay: about 30 fps, at most 2x resolution, nothing drawn off screen or redrawn when unchanged, effects paused on screens not in focus and in list rows not visible, at most one Skia canvas per Liquid_Element and only near the visible area, and an early frame-time check that the User runs on their own physical devices (70.5 to 70.8, 70.14 to 70.16).
  - Spiders and bats: drawn with `react-native-svg` and moved by Reanimated transforms on the UI thread, with touch detected by React Native Gesture Handler (67.15, 67.16).
  - Inset shadows: the debossed panels, wells and Niches use React Native `boxShadow` with inset layers, which only the New_Architecture draws. Expo SDK 58 with React Native 0.88 runs only on the New_Architecture, so this is a requirement (3.11) rather than a reason to bake the panels.
- State: TanStack Query for server-shaped data behind repository interfaces; Zustand persisted to device storage for local state. The device storage is `expo-sqlite/kv-store` from the `expo-sqlite` package (a drop-in replacement for AsyncStorage with synchronous APIs, [Expo SDK 58 SQLite docs](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/)), installed with `npx expo install expo-sqlite`.
- Image decoding: the Spine_Colourist decodes JPEG and PNG images and reads their pixels with React Native Skia, which the Cread_App already uses for the liquid shaders, the cobwebs and the dust mask; no separate JPEG or PNG decoder is added.
- Book content: the full plain text of a set of Project Gutenberg books is bundled and paginated on device. Other catalogue books show cover and metadata only.
- Testing: Jest (`jest-expo`), React Native Testing Library and fast-check. Visual fidelity is reviewed manually by the user, screen by screen; there is no automated screenshot diffing.

### Out of scope

- The backend, database, real authentication, push notifications and a real-time chat server.
- Empty-account states. Every account, new or existing, is seeded with the Prototype's sample history (see Requirement 77), because the Prototype designs no empty states.

### Assumptions

- Google and Apple sign-in, password reset, emailed sign-in links, data export and account deletion are complete in the UI and mocked.
- Notification and reminder settings are stored locally. Scheduling a real daily reminder with `expo-notifications` is optional.
- Barcode scanning and photo upload use the device camera and picker where the Prototype shows them, and their results feed the Mock_Backend.
- The Prototype's sample data (Irisftw, PixelPioneer, Marlow_reads, Clerval, the Night Shift club, swap no. 0007 and the rest) seeds the Mock_Backend.
- Pages read count toward the daily goal and the streak whether or not a Checkpoint before them has been passed. Only race standings and league XP wait for Checkpoints.

### Notes on the Prototype

- The Prototype confirms one-tap actions in place: the control's label changes to the confirmation text and the control is disabled (`data-done` in `app.js`). It has no toast component. These requirements port the in-place confirmation.
- Some sample values in the Prototype disagree with each other (for example, the daily goal defaults to 10 pages at sign-up, while Today shows a goal of 20; Quests shows "5 h left" at 09:41). The Cread_App derives each value from its source (Requirement 79), so a few numbers will differ from the static Prototype.
- Back controls in `flows.md` name fixed targets. The Cread_App uses native back history so that a screen opened from elsewhere returns to where the User came from (Requirement 16).
- The Aids_Screen, Lapsed_Screen, Chapter_Done_Screen, Finished_Screen and Reader_Screen have no visible Back control in the Prototype. They rely on the platform back gesture and button (Requirement 16).
- A few states the Prototype does not draw are filled in with the Prototype's components and short new copy, for review: Today with the goal met (27.5), Chapter done with the goal not met (45.3), no words due (46.8), no club (50.8), a catalogue book without bundled text (34.8), a rejected log-in (21.8), denied permissions (57.4, 80.3), loading and failed data (74.8, 74.9) and a closed swap chat (60.18).
- The Prototype's "Keep reading" link after a right checkpoint answer opens Chapter done. The Cread_App returns to the page instead (43.3) and opens Chapter done at the end of a chapter (17.5).

### Open questions

- None. The image decoder for Requirement 15 is React Native Skia and the key-value storage module for the Local_Store is `expo-sqlite/kv-store` (see "Scope decisions recorded from the user").

## Glossary

### Systems and parts

- **Cread_App**: the Expo React Native application in `cread/` (Expo SDK 58, React Native 0.88, React 19.3, expo-router 58 with typed routes and the React Compiler).
- **Starter_Template**: the default `create-expo-app` project for Expo SDK 58 that `cread/` was created from (Home and Explore tabs, themed components, `scripts/reset-project.js` and its demo images).
- **New_Architecture**: React Native's Fabric renderer with TurboModules and bridgeless mode, the only architecture React Native 0.88 runs on, and the one under which the `boxShadow` style draws inset and outer shadow layers.
- **Prototype**: the UI reference in `design/`: `index.html` (screen markup), `app.css`, `app.js`, `spooky.css`, `spooky.js`, `liquid.js` and `img/`.
- **Board_Chrome**: the parts of the Prototype that present the phone screens on a web page and are not ported: the page background of `html` and `html.spooky`, `.board-head`, `.board`, `.group`, `.group-head`, `.shot`, `.shot-head`, `.jump`, `.wrapw`, and the `.phone` frame's 46 px corner radius and outer device-frame `box-shadow`.
- **Flow_Map**: `design/flows.md`, the list of every control on every Prototype screen and the screen or action it leads to.
- **Flow_Map_Control**: a control of the Cread_App that ports a Prototype element listed in a Flow_Map row, matched by its screen and that element rather than by its label, so that labels derived from Seed_Data (for example "Read the next {k} pages") and Spooky_Theme wordings still match; a control in a night Content_Variant takes the row of the day control of the same kind in the same block, and rows marked "field" are input fields, not Flow_Map_Controls.
- **Reference_Frame**: the Prototype phone frame, 393 × 852 pt, portrait.
- **Safe_Area_Inset**: the distance in pt from the top or bottom edge of the screen that the operating system reports as covered by the status bar, camera cutout, home indicator or navigation bar.
- **Status_Fade**: the gradient of the Prototype's `.status` element, ported without its sample "9:41" clock and battery because the system status bar shows over it.
- **Onboarding_Layout_Screen**: a screen whose Prototype markup is `.screen.ob` (54 pt top, 24 pt side and 26 pt bottom padding), namely the Welcome_Screen to the First_Book_Screen (01 to 09), the Lapsed_Screen, the Chapter_Done_Screen, the Finished_Screen, the Add_Paper_Screen and the Add_Own_Screen.
- **Day_Theme**: the parchment theme defined by `:root` in `app.css`.
- **Spooky_Theme**: the night theme defined by `html.spooky` in `app.css` and by `spooky.css` and `spooky.js`.
- **Light_Background**: an area drawn in the Day_Theme `paper` colour, or in the Aged or Sharp reading paper of the reading aids (42.1) in either theme; every other screen, sheet or paper colour (`coal`, `well`, every Spooky_Theme screen colour, the Night paper) is a dark background.
- **Theme_System**: the typed token set for both themes and the React context that provides the active theme.
- **Theme_Control**: a control that changes the theme, namely the Room_Screen's "By day" and "After dark" room cards (`data-spooky-set`) and the Settings_Screen's "Spooky mode" switch (`data-spooky-toggle`).
- **Room_Card**: one of the two room buttons of the Room_Screen (`.room` in the Prototype), "By day" (`data-spooky-set="0"`) and "After dark" (`data-spooky-set="1"`), each a Theme_Control.
- **Copy_Table**: the typed table of every user-facing string, each with a day wording and an optional spooky wording.
- **Content_Variant**: a block of content that differs by theme, marked `.only-day` / `.only-night` in the Prototype.
- **Font_Loader**: the part of the Cread_App that registers and loads the bundled font files.
- **Font_Face**: one font family at one weight and one style (upright or italic), shipped as one font file.
- **Icon_Set**: the Phosphor icons (fill weight) used by the Prototype's SVG symbol sheet.
- **Vector_Art**: the drawings other than icons that the Cread_App draws with `react-native-svg` from the Prototype's SVG sources, as listed in 7.3 and, for the spiders and the goal moon, generated as in 7.6 (the cobwebs of 7.6 are Skia paths, not Vector_Art).
- **Texture_Set**: the PNG images baked from the Prototype's noise textures: the fine-grain textures at 2x and 3x, the large, soft textures at 1x, and the floor fog and stage fog images with their fades baked in (8.1, 8.9).
- **Texture_Baker**: the script in `cread/scripts/` that renders the Texture_Set from the Prototype's SVG definitions.
- **Seal_Image_Set**: the PNG images of lit Wax_Seals that the Texture_Baker renders from the Prototype's wax lighting filter (`waxFilter` in `app.js`), one per emblem, tone, ragged-edge variant, seal size and scale.
- **Navigator**: the expo-router route tree in `cread/src/app/`.
- **Navigation_History**: the ordered list of screens the Navigator has opened since launch or since it was last cleared (16.12), ending with the current screen, each entry recording the screen and its subject (the book, member, club, drawer, race or swap it shows, where it shows one), not kept across launches.
- **Edit_Mode**: the state of the Card_Screen, Goal_Screen or Reminder_Screen from the moment the Navigator opens it from its Settings_Screen row ("Reader card", "Daily goal" or "Reminder", the rows marked `data-edit` in the Prototype) until the User leaves it; the same screen reached in the onboarding flow is not in Edit_Mode, and no other screen has an Edit_Mode (the Settings_Screen's "Reading aids" row opens the Aids_Screen, which has none).
- **Back control**: a control that the Prototype labels "Back" (`aria-label="Back"`, the caret-left icon button at the top left of a screen) and the Flow_Map lists as "Back →", which excludes "Close the book" and "Back to the page".
- **Tab_Bar**: the bottom bar with the tabs Today, Library, Races and Club.
- **Bottom_Sheet**: a panel that slides up over a screen (`.sheet` in the Prototype).
- **Done_Control**: a control that, when pressed, replaces its label with a confirmation text and becomes disabled (`data-done`).
- **Confirm_Control**: a Done_Control for an irreversible action that asks for a second tap first (`data-confirm`).
- **Armed**: the state of a Confirm_Control after the first tap, showing its confirm text.
- **Done_State**: the state of a Done_Control after its action has succeeded: the label shows the confirmation text, presses do nothing, the accessibility state is disabled, and the control takes the Prototype's disabled style for its class where `app.css` defines one (`.btn[disabled]`, `.btn-sm[disabled]`, `.opts-sheet .set:disabled`).
- **Or_Divider**: the Prototype's `.or` element, the word "or" shown in capitals and centred between two 1 pt horizontal rules that fill the rest of the content width.
- **Spine**: a book drawn spine-out on a shelf.
- **Faceout**: a book drawn cover-out on a shelf; while the User is reading it, with a bookmark tab showing the percentage read (13.5).
- **Binding**: one of the spine styles in the "bindings" section of `app.css`: cloth with bands (default), `hubs`, `calf`, `gilt`, `pb`, `lat`, `twin`.
- **Ornament**: the binder's tool stamped on a Spine: the star `--orn-a` by default, or `o-b`, `o-c`, `o-0`; in the Spooky_Theme the night tools `--orn-na`, `--orn-nb`, `--orn-nc`.
- **Spine_Colourist**: the module that computes a Spine's cloth colour and title colour from a cover image (`coverColours()` in `app.js`).
- **Lab_Colour**: a colour's CIE 1976 L\*a\*b\* value (lightness 0 to 100, a, b), converted from and to sRGB with the D65 white point as `toLab()` and `fromLab()` in `app.js` do.
- **Lab_Distance**: the Euclidean distance between two Lab_Colours.
- **Contrast_Ratio**: the WCAG 2 contrast ratio (L1 + 0.05) / (L2 + 0.05) of two sRGB colours, where L1 and L2 are the relative luminances of the lighter and the darker colour (`contrast()` in `app.js`).
- **Colour_Group**: a set of colour bins merged by the Spine_Colourist (15.1), whose colour is the average red, green and blue of all its pixels and whose share is its pixel count divided by the number of pixels counted in 15.1.
- **Shelf_Layout**: the module that lays books out on planks for the whole shelf (`deal()` in `app.js`).
- **Niche**: the debossed shelf recess that holds Spines and Faceouts.
- **Welcome_Alcove**: the arched recess at the top of the Welcome_Screen (`.alcove` in the Prototype) that holds five Spines and a Candle; it is not a Niche, and the whole of it is the Candle's box touched in 68.6.
- **Ledge**: the stained-wood shelf board under a Niche.
- **Brass_Plate**: the label on a Ledge, optionally a link.
- **Library_Card**: the typed card object (reader card, index card, finished card, exchange slip, borrow card, the word review flash card).
- **Stamp**: the rotated ink stamp (`.stamp`): red, blue or big, drawn on a Library_Card, in a list row, on a chat Meet_Up card or on the Book_Screen.
- **Wax_Seal**: a badge drawn as pressed wax in red, gold or moss, or unpressed ("off").
- **Candle**: the streak object: a wax column whose height and flame show the streak state.
- **Track**: the race groove with fill, Checkpoint markers and reader pins.
- **Race_Position**: the Canonical_Page at which a race reader stands in a race, counting only the pages before that reader's first unpassed Checkpoint (41.8), as the Races_Screen standings show it ("p. {page}"); 158, 112, 70 and 30 for Irisftw, the User, PixelPioneer and Marlow_reads in Seed_Data.
- **Goal_Ring**: the daily goal progress ring on Today.
- **Text_Pipeline**: the script in `cread/scripts/` that turns Project Gutenberg plain-text files into the bundled book format.
- **Bundled_Book**: a book whose full text ships with the Cread_App.
- **Catalogue_Book**: a book in the catalogue with cover and metadata; it may or may not be a Bundled_Book.
- **Pagination_Engine**: the module that splits a Bundled_Book into Canonical_Pages and Screen_Pages.
- **Canonical_Page**: a page of a Bundled_Book in a fixed, device-independent page system; page numbers, Checkpoints, notes, search locks and races use Canonical_Pages.
- **Screen_Page**: the text that fits one Reader_Screen view for the current device, font and reading aids.
- **Furthest_Page**: the highest Canonical_Page the User has read past in a book.
- **Reading_Pace**: the User's minutes of active reading (as counted for the Chapter_Done_Screen's Reading time, 45.1) divided by the Canonical_Pages the User read, over the 7 days ending today on the Mock_Clock, or 1.5 when the User read no page in those days; 1.2 in Seed_Data.
- **Checkpoint**: a three-option question at a Canonical_Page, set automatically or by a friend.
- **Checkpoint_Engine**: the module that places Checkpoints, generates automatic questions and verifies written ones.
- **Streak_Engine**: the module that computes Lit_Days, Freezes, the current streak and the longest streak.
- **Lit_Day**: a calendar day on which the User met the daily goal.
- **Freeze**: an item that covers one missed day of a streak.
- **Missed_Day**: a past local calendar day on the Mock_Clock that is neither a Lit_Day nor frozen.
- **Open_Missed_Day**: yesterday, while it is a Missed_Day that directly follows a Lit_Day or a frozen day and the local midnight that ends today has not passed, the only day a Freeze can cover (28.3).
- **XP_Balance**: the XP the User can spend, equal to every XP award the User has received (from the Seed_Data value on) minus the XP spent on Freezes, kept apart from the weekly league XP.
- **Friend_Streak**: the streak the User shares with one friend who keeps it with them (in Seed_Data only PixelPioneer), counted as the consecutive local calendar days, ending today when both have a Lit_Day today and yesterday otherwise, on which each of the two had a Lit_Day or a frozen day.
- **Word_Scheduler**: the module that decides when a saved word is due for review.
- **Hunt_Line**: one sentence of a Bundled_Book that the week's hunt asks the User to find, with its clue and its miss hint; a week's hunt has 5 Hunt_Lines.
- **Current_Hunt_Line**: the Hunt_Line, found or not, that the Repository_Layer returns as this week's line to find (in Seed_Data, the third of 5, "His garret was under the roof of a high, five-storied house and was more like a cupboard than a room." in Crime and Punishment, with the first 2 found).
- **Hunt_Mode**: the state of the Reader_Screen opened by "Open the book to hunt", in which the hunt bar shows and a tap on the page is a guess.
- **Paper_Shelf**: the list of physical books a member owns, shown on the Exchange.
- **Swap_Request**: a request by one member for one book on another member's Paper_Shelf.
- **Swap**: an agreed exchange of one book for one book between two members.
- **Meet_Up**: an agreed day, time and Public_Place for a Swap handover.
- **Public_Place**: a café, library, bookshop or museum returned by the place search.
- **Exchange_Rules**: the module that enforces the Swap_Request and Swap rules.
- **Spooky_Layer**: the cobwebs, spiders, dust, fog, light and other effects drawn only in the Spooky_Theme.
- **Rarity_Gate**: the scheduler that lets an occasional effect happen with a probability and then holds a quiet spell (`rare()` in `spooky.js`).
- **Liquid_Sim**: the TypeScript port of the SIM part of `liquid.js` (drips, drops and wax runs).
- **Liquid_Renderer**: the Skia component that draws a Liquid_Element with the shaders ported from `liquid.js`.
- **Liquid_Element**: a coal button, a small coal button, a progress bar, a race groove or a Candle drawn by the Liquid_Renderer.
- **Motion_Policy**: the effective reduce-motion state: on when the in-app Reduce motion setting is on or the operating system's reduce-motion setting is on.
- **Repository_Layer**: the typed TypeScript interfaces through which the Cread_App reads and changes server-shaped data.
- **Query_Layer**: the TanStack Query hooks that wrap the Repository_Layer for screens.
- **Mock_Backend**: the local implementations of the Repository_Layer, with Seed_Data and simulated rules.
- **Seed_Data**: the sample data taken from the Prototype's markup and data tables (`BOOKS`, `META`, `PAPER`, `SHELVES`, `FRIENDS`, `CLUBS`, `NOTES`, `WORDS`, `VENUES`, `CLUBPLACES`, `CASE` and others in `app.js`).
- **Mock_Clock**: the injectable clock used by the Mock_Backend and the engines.
- **Demo_Date**: 09:41 local time on Tuesday 13 April 2027, the moment the Prototype's sample data describes.
- **Local_Store**: the Zustand stores persisted to device storage through `expo-sqlite/kv-store`.
- **Device_Services**: the Expo modules for camera, image picker, image manipulation, clipboard, speech, file system and (optionally) notifications.
- **Notification_Preview**: the well on the Reminder_Screen (`.well.notif`) that shows the reminder's title and body as the notification will read.
- **Reminder_Notification**: the daily local notification the Cread_App schedules for the saved reminder time where local notifications are enabled in the build (24.8).
- **Screen_Gallery**: a development-only route that lists all 52 screens and opens any of them in either theme.
- **Test_Suite**: the Jest tests of the Cread_App.
- **User**: the person signed in to the Cread_App (`corvid_reads` in Seed_Data).
- **Other_Reader**: any member in Seed_Data other than the User.
- **Valid_Email_Address**: the text of an Email field, with leading and trailing spaces removed, that has at most 254 characters, no spaces and exactly one "@", with 1 to 64 characters before the "@" and, after it, two or more labels separated by single dots, each label 1 to 63 letters, digits or hyphens that neither starts nor ends with a hyphen.
- **Trimmed_Name**: the text of the Card_Screen's Reader name field with leading and trailing whitespace removed.
- **Name_Check**: the Repository_Layer request, made when the Card_Screen opens and each time the Reader name field's text changes, that answers whether a Trimmed_Name of 3 or more characters is another member's reader name.
- **Kept_Photo**: the 192 × 192 px JPEG made from the last photo the User picked for the reader card (22.7), kept on the device until "take it off" deletes it (22.13), whether or not it is the chosen face.
- **Photo_Face**: the face choice in which the Kept_Photo, rather than a face colour, is the User's face.
- **Feed_Item**: one entry of the friends feed from the Repository_Layer (74.1), holding an Other_Reader, an event text, a detail line with its time, a kudos count and whether the User has given kudos.
- **Inbox_Item**: a message in the User's inbox held by the Repository_Layer, with the Other_Reader it is from (or none), its message, an optional detail, its creation time on the Mock_Clock, its read state and one action.
- **Relative_Time**: the age of an Inbox_Item on the Mock_Clock, written "{n} min ago" under 60 minutes (n whole minutes, at least 1), "{n} h ago" from 60 minutes to under 24 hours (n whole hours), "Yesterday" from 24 hours on when the item was created on the previous calendar day, and "{d} days ago" otherwise (d the number of calendar days between the two dates).
- **Unread_Item**: an Inbox_Item that the Repository_Layer has not marked read (30.6), including every Inbox_Item added after the User last opened the Inbox_Screen, for example a lapse notice (58.13).

### Screens

Each screen is the Prototype screen with the same number and hash id.

- **Welcome_Screen**: 01 `#welcome`.
- **Sign_Up_Screen**: 02 `#signup`.
- **Log_In_Screen**: 03 `#login`.
- **Card_Screen**: 04 `#card`.
- **Goal_Screen**: 05 `#goal`.
- **Comfort_Screen**: 06 `#comfort`.
- **Room_Screen**: 07 `#room`.
- **Reminder_Screen**: 08 `#reminder`.
- **First_Book_Screen**: 09 `#firstbook`.
- **Today_Screen**: 10 `#today`.
- **Streak_Screen**: 11 `#streak`.
- **Lapsed_Screen**: 12 `#lapsed`.
- **Quests_Screen**: 13 `#quests`.
- **Inbox_Screen**: 14 `#inbox`.
- **Library_Screen**: 15 `#library`.
- **Shelf_Screen**: 16 `#shelf`.
- **Drawer_Screen**: 17 `#drawer`.
- **Book_Screen**: 18 `#book`.
- **Reader_Screen**: 19 `#reader`.
- **Reader_Menu_Screen**: 20 `#menu`.
- **Book_Search_Screen**: 21 `#booksearch`.
- **Contents_Screen**: 22 `#contents`.
- **Aids_Screen**: 23 `#aids`.
- **Checkpoint_Screen**: 24 `#checkpoint`.
- **Write_Screen**: 25 `#write`.
- **Chapter_Done_Screen**: 26 `#done`.
- **Finished_Screen**: 27 `#finished`.
- **Words_Screen**: 28 `#words`.
- **Races_Screen**: 29 `#race`.
- **New_Race_Screen**: 30 `#newrace`.
- **Race_End_Screen**: 31 `#raceend`.
- **League_Screen**: 32 `#league`.
- **Club_Screen**: 33 `#club`.
- **Note_Screen**: 34 `#note`.
- **Members_Screen**: 35 `#members`.
- **Find_Screen**: 36 `#find`.
- **New_Club_Screen**: 37 `#newclub`.
- **Read_Along_Screen**: 38 `#readalong`.
- **Friend_Screen**: 39 `#friend`.
- **Exchange_Screen**: 40 `#exchange`.
- **Add_Paper_Screen**: 41 `#addpaper`.
- **Add_Own_Screen**: 42 `#addown`.
- **Their_Shelf_Screen**: 43 `#theirshelf`.
- **Swap_Offer_Screen**: 44 `#swapoffer`.
- **Swap_Done_Screen**: 45 `#swapdone`.
- **Swap_Chat_Screen**: 46 `#swapchat`.
- **Profile_Screen**: 47 `#profile`.
- **Friends_Screen**: 48 `#friends`.
- **Seals_Screen**: 49 `#seals`.
- **Settings_Screen**: 50 `#settings`.
- **Places_Screen**: 51 `#places`.
- **Account_Screen**: 52 `#account`.

### Sheets

- **Club_Sheet**: `#clubSheet` on the Club_Screen.
- **Friend_Sheet**: `#friendSheet` on the Friend_Screen.
- **Own_Book_Sheet**: `#ownSheet` on the Exchange_Screen.
- **Chat_Sheet**: `#chatSheet` on the Swap_Chat_Screen.
- **Meet_Sheet**: `#meetSheet` on the Swap_Chat_Screen.
- **Delete_Sheet**: `#delSheet` on the Account_Screen.
- **Dictionary_Sheet**: `#dict` on the Reader_Screen.

## Requirements

### Requirement 1: Project foundation

**User Story:** As a developer, I want the Expo starter template replaced by the Cread project structure, so that every later screen is built on one consistent base.

#### Acceptance Criteria

1. THE Cread_App SHALL contain none of these Starter_Template files: `src/app/explore.tsx`; `src/components/animated-icon.tsx`, `src/components/animated-icon.web.tsx`, `src/components/animated-icon.module.css`, `src/components/app-tabs.tsx`, `src/components/app-tabs.web.tsx`, `src/components/external-link.tsx`, `src/components/hint-row.tsx`, `src/components/themed-text.tsx`, `src/components/themed-view.tsx`, `src/components/web-badge.tsx` and `src/components/ui/collapsible.tsx`; `src/constants/theme.ts`; `src/hooks/use-color-scheme.ts`, `src/hooks/use-color-scheme.web.ts` and `src/hooks/use-theme.ts`; `src/global.css`; `scripts/reset-project.js`; and the demo images `assets/images/expo-badge.png`, `assets/images/expo-badge-white.png`, `assets/images/expo-logo.png`, `assets/images/logo-glow.png`, `assets/images/react-logo.png`, `assets/images/react-logo@2x.png`, `assets/images/react-logo@3x.png`, `assets/images/tutorial-web.png` and the folder `assets/images/tabIcons/`.
2. THE Cread_App SHALL hold only Navigator route and layout files under `src/app/` and keep every component, hook, engine, repository, Mock_Backend, Seed_Data, Theme_System, Copy_Table and asset file outside `src/app/`, so that no file under `src/app/` is imported by any other source file.
3. WHEN `npx expo install --check` runs in `cread/`, THE Cread_App SHALL exit with code 0 and report no installed package whose version is outside the range Expo SDK 58 specifies for that package.
4. THE Cread_App SHALL declare `@shopify/react-native-skia`, `react-native-svg`, `@tanstack/react-query`, `zustand` and `expo-sqlite` (installed with `npx expo install expo-sqlite`, whose `expo-sqlite/kv-store` is the key-value storage the Local_Store persists to) under `dependencies` in `package.json`, and `jest-expo`, `@testing-library/react-native` and `fast-check` under `devDependencies`.
5. THE Cread_App SHALL type-check all its source code in TypeScript strict mode: `tsconfig.json` sets `compilerOptions.strict` to `true`, no `.js` or `.jsx` file exists under `src/`, and no `.ts` or `.tsx` file under `src/` or `scripts/` contains a `@ts-nocheck` directive.
6. WHEN `npx expo lint` runs in `cread/`, THE Cread_App SHALL lint with the ESLint configuration committed in the project, without prompting to install or set up ESLint, and exit with code 0 and zero reported errors.
7. THE Cread_App SHALL keep the `ios/` and `android/` directories out of version control, with both listed in `.gitignore` and no file under either directory tracked.
8. THE Cread_App SHALL keep no Starter_Template code in the files it retains from the Starter_Template (`src/app/_layout.tsx`, `src/app/index.tsx` where present, and `package.json`): no "Welcome to Expo" home screen, no Home or Explore tab, no `AnimatedSplashOverlay` and no `reset-project` package script.
9. WHEN `npx tsc --noEmit` runs in `cread/`, THE Cread_App SHALL exit with code 0 and zero reported errors.
10. WHEN `npx expo-doctor` runs in `cread/`, THE Cread_App SHALL exit with code 0 with every check passed.
11. WHEN `npx expo prebuild --clean` regenerates `ios/` and `android/` from `app.json` and the config plugins, THE Cread_App SHALL build and launch on iOS and on Android with no manual change to any file in the generated directories.

### Requirement 2: App configuration and branding

**User Story:** As the product owner, I want the app identity and native settings to be Cread's, so that the installed app looks like Cread from the home screen onward.

#### Acceptance Criteria

1. THE Cread_App SHALL set the display name in `app.json` to "Cread", so that "Cread" shows under the icon on the iOS home screen and in the Android launcher, and SHALL keep the scheme `cread` and the portrait orientation, with every screen staying portrait when the device is turned.
2. THE Cread_App SHALL replace each template image that `app.json` names for the app icon (the universal icon, the iOS icon, the Android adaptive icon foreground, background and monochrome layers, and the web favicon) with a Cread image of the Day_Theme wordmark "CREAD" in the style of `.wordmark` in `app.css` (Orbitron 800, letter spacing 0.14 em, with its text shadow) on the `paper` colour with the paper texture (`--tex`), where the adaptive foreground and monochrome layers hold the wordmark alone, the adaptive background layer holds the textured paper alone, and the whole wordmark lies inside the adaptive icon safe zone (the centred circle 66 dp across on the 108 dp layer).
3. THE Cread_App SHALL show the splash screen as the Day_Theme wordmark "CREAD" alone (no texture or panel behind it), centred and with no letter clipped on iOS and on Android 12 or later, over a solid Day_Theme `paper` background (`#d8c8b2`), whatever theme the User last chose and whether the operating system's appearance is light or dark.
4. WHILE the Font_Loader is loading the bundled fonts, the Local_Store is loading its stores or a query of the first screen chosen by 16.11 is pending, and for no longer than 5 s from the start of these loads, THE Cread_App SHALL keep the splash screen visible, counting a load that has failed as finished.
5. THE Cread_App SHALL draw every screen and Bottom_Sheet in the theme chosen in the app (the Day_Theme until the User picks "After dark" or turns on "Spooky mode"), and SHALL draw the same colours with the operating system's appearance set to light or to dark, including after that setting changes while the Cread_App is open.
6. WHILE any screen other than the Reader_Screen (whose status bar is hidden, 37.1) is shown, THE Cread_App SHALL draw the status bar content (clock, signal and battery icons) dark over a Light_Background and light over any other background, including the `coal` screens of 19.1 and every Spooky_Theme screen, where the background is the area directly under the status bar (on the Aids_Screen, the page preview), and SHALL switch the content colour within 100 ms of that area's colour changing (a screen change, a theme applied by 4.4 to 4.6, or a paper change on the Aids_Screen).
7. WHERE the Cread_App runs on Android, THE Cread_App SHALL draw edge to edge, so that the colour and texture at the top and bottom edges of the screen (or of an open Bottom_Sheet) show behind the transparent status bar and navigation bar, with no band or scrim of another colour in either bar area, in both gesture and 3-button navigation.
8. IF any load of criterion 4 is still unfinished 5 s after the loads began, THEN THE Cread_App SHALL hide the splash screen and show the first screen chosen by 16.11, treating an unfinished font or store load as failed (6.7, 78.4) and showing the loading placeholder of 74.8 in each section whose query is still pending.
9. WHEN the splash screen hides, THE Cread_App SHALL draw the first screen chosen by 16.11 in the persisted theme from its first visible frame, with no frame in between that shows a blank white or black screen or the other theme's colours.
10. WHERE the Cread_App runs on Android, THE Cread_App SHALL draw the navigation bar buttons or gesture handle dark over a Light_Background and light over any other background, where the background is the area directly under the navigation bar, including while a Bottom_Sheet is open.

### Requirement 3: Design tokens

**User Story:** As a developer, I want every colour, size, radius and shadow of the Prototype as typed tokens, so that screens match the Prototype without copying raw values.

#### Acceptance Criteria

1. THE Theme_System SHALL define one token for each of the 25 colour, RGB-triplet and font-family CSS custom properties that `app.css` sets on `:root` or `html.spooky` (the colours `paper`, `paper-hi`, `ink`, `ink-2`, `coal`, `coal-rim`, `coal-deep`, `cream`, `cream-2`, `ember`, `ember-ink`, `gold`, `ok`, `bad`, `well`, `pit` and `well-2`; the RGB triplets `ink-rgb`, `pf-rgb`, `shade-rgb` and `hi-rgb`; the font families `display`, `ui`, `book` and `typed`), with its `:root` value in the Day_Theme set and its `html.spooky` value in the Spooky_Theme set, where each font-family token names the first family of its Prototype stack (Orbitron, Montserrat and Literata by day; Cinzel for `display` in the Spooky_Theme) except `typed`, which names the typewriter font of 6.2; image-valued custom properties (textures, Ornaments and `--drip`) are outside this criterion.
2. THE Theme_System SHALL expose a Day_Theme token set and a Spooky_Theme token set with identical keys and TypeScript types, in which each token that the Prototype does not override for the Spooky_Theme (in `html.spooky`, a `.spooky` rule or `spooky.css`) holds its Day_Theme value.
3. THE Theme_System SHALL define a shadow token in the React Native `boxShadow` style for each `box-shadow` value in a Prototype style rule outside the Board_Chrome, including the `--press` custom property and the pressed (`:active`) and disabled states and excluding `:hover` rules, with each layer's order, x and y offsets, blur, spread, colour and inset flag equal to the Prototype's and each `var()` colour reference resolved to the theme's token value.
4. THE Theme_System SHALL define a gradient token for each `linear-gradient`, `radial-gradient` and `repeating-linear-gradient` value in a Prototype style rule outside the Board_Chrome and `:hover` rules, including those of buttons, progress bars, Track fills, Ledges, Brass_Plates, drawers, Wax_Seals, Candles, room arches and the Spine pieces `--sp-head`, `--sp-band`, `--sp-hub`, `--sp-weave`, `--sp-leaf` and `--sp-lat`, with the Prototype's gradient type, direction or centre and shape, and every colour stop at its position.
5. THE Theme_System SHALL define as tokens the sizes, spacings, border widths and corner radii set in the Prototype's style rules outside the Board_Chrome, converted at 1 CSS px to 1 pt (the Reference_Frame scale) and not scaled by device width, including buttons with a minimum height of 52 pt and a 16 pt radius, small buttons with a minimum height of 44 pt and a 14 pt radius, wells with a 6 pt rim, a 30 pt radius and 14 pt padding, and screen padding of 58 pt top, 20 pt sides and 112 pt bottom.
6. THE Theme_System SHALL provide the active token set (the Day_Theme set or the Spooky_Theme set) through a React context to every screen, Bottom_Sheet and shared component.
7. WHEN the active theme is applied (4.4, 4.5, 4.6), THE Theme_System SHALL re-render every visible screen and Bottom_Sheet with the new token set in a single React commit, and every other mounted screen before it next becomes visible, without unmounting any screen, so that each screen keeps its scroll position and entered text.
8. THE Cread_App SHALL take every colour, font family, shadow, gradient, size and radius that a screen, Bottom_Sheet or shared component draws from the active token set, with no colour literal (hex, `rgb()`, `rgba()` or a named colour other than `transparent`), font family name, `boxShadow` value or gradient definition in their source outside the Theme_System, except in the Liquid_Renderer's shader code.
9. THE Theme_System SHALL define a colour token for each literal colour, outside a shadow or gradient, that a Prototype style rule outside the Board_Chrome, or a style or SVG fill set in `index.html`, `app.js` or `spooky.js`, applies to a ported element (for example the Library_Card paper and text, the Stamp inks and the groove background).
10. THE Theme_System SHALL define the maximum interface text scale multiplier used by 73.2 as one token with the value 2.0 in both theme sets.
11. THE Cread_App SHALL run on the New_Architecture on iOS and on Android, so that the inset and outer `boxShadow` tokens of 3.3 draw the debossed panels, wells and Niches without baked images.

### Requirement 4: Theme switching and persistence

**User Story:** As a reader, I want to pick the day room or the after-dark room and have the app remember it, so that the library always opens in the room I chose.

#### Acceptance Criteria

1. THE Cread_App SHALL offer the Theme_Controls: on the Room_Screen, the room card "By day", which selects the Day_Theme, and the room card "After dark", which selects the Spooky_Theme; and on the Settings_Screen, the "Spooky mode" switch in the Appearance block, which turns the Spooky_Theme on and off.
2. THE Cread_App SHALL set the state of every Theme_Control from the active theme, changing it at the moment a theme change is applied rather than at the press: for the Day_Theme, "By day" marked pressed, "After dark" not pressed and the "Spooky mode" switch off; for the Spooky_Theme, "After dark" marked pressed, "By day" not pressed and the "Spooky mode" switch on.
3. WHEN a theme change is applied, THE Local_Store SHALL save the new theme.
4. WHILE the Motion_Policy is off, WHEN the User switches to the Spooky_Theme, THE Cread_App SHALL play the nightfall transition: a full-screen veil drawn above all screen content, with the near-black-to-black radial gradient of `.nightfall` in `spooky.css` centred half-way across and 40 % down the screen, fades in (ease-in) over 550 ms from the press; the Spooky_Theme is applied 640 ms after the press; and the veil then fades out over 550 ms, ending 1,190 ms after the press.
5. WHILE the Motion_Policy is off, WHEN the User switches to the Day_Theme, THE Cread_App SHALL play the dawn transition, with no bats: a full-screen veil drawn above all screen content, with a radial gradient from `#f3e2c4` at its centre (half-way across, 40 % down the screen) to `#d8c8b2` at the edges, fades in (ease-in) over 300 ms from the press; the Day_Theme is applied 330 ms after the press; and the veil then fades out over 300 ms, ending 630 ms after the press.
6. WHILE the Motion_Policy is on, WHEN the User changes the theme, THE Cread_App SHALL apply the new theme on the press, with no veil and no bats.
7. WHILE a theme transition has not yet applied its theme (from the press until 640 ms after it for the nightfall transition, or 330 ms after it for the dawn transition), THE Cread_App SHALL ignore presses on every Theme_Control, leaving the theme, the Theme_Control states and the Local_Store unchanged.
8. WHEN a theme change is applied, THE Cread_App SHALL set the Paper reading aid to Night for the Spooky_Theme and to Aged for the Day_Theme, replacing whichever Paper option was selected (Sharp included), as if the User had chosen that option on the Aids_Screen (Requirement 42.4).
9. WHEN the Cread_App launches, THE Cread_App SHALL show the first screen in the theme saved in the Local_Store, or in the Day_Theme if no theme is saved or the saved theme cannot be read (Requirement 78.4), without playing a transition.
10. WHILE the Motion_Policy is off, WHEN the User switches to the Spooky_Theme, THE Cread_App SHALL fly 6 bats above the nightfall veil as `bats()` in `spooky.js` does: each bat starts 220 ms plus a random 0 to 700 ms after the press; crosses in a straight line at constant speed for a random 1.1 to 2.4 s, from 120 to 420 pt beyond the left edge to 160 pt beyond the right edge; starts 25 % to 110 % of the screen height from the top and rises by 30 % to 90 % of the screen height; is drawn at 0.35 to 1.85 times the 80 × 40 pt Prototype bat with opacity 0.55 to 1; flaps and bobs as `.fbat` in `spooky.css`; and is removed when its crossing ends.
11. IF the User selects the Room_Screen card of the theme that is already active, THEN THE Cread_App SHALL leave the theme unchanged and play no transition.

### Requirement 5: Copy and content variants

**User Story:** As a reader in spooky mode, I want the words and picks to change with the room, so that the night theme is a full theme and not only a palette.

#### Acceptance Criteria

1. THE Copy_Table SHALL contain, for each of the 36 `data-spooky` attributes inside the 52 screens and their sheets in `index.html` (35 distinct day and spooky pairs, because "Short reads" / "Ghost stories" appears on both a Library_Screen drawer and the Drawer_Screen heading; the file's 37th attribute is on the design board's Exchange group heading, outside every screen, and is excluded) and for each of the 3 night wordings that `app.js` sets (the Today tab label "Today" / "Tonight", the Swap_Done_Screen slip stamp "Exchanged" / "Sealed" shown after both hand-overs, and the Library_Screen plate "On paper · {n}" / "In the flesh · {n}"), an entry whose day and spooky wordings, with any named placeholders filled with the Prototype's sample values, equal the Prototype's day text and night text.
2. WHILE the Spooky_Theme is active, THE Copy_Table SHALL return the spooky wording of each entry that has a spooky wording.
3. WHILE the Day_Theme is active, THE Copy_Table SHALL return the day wording of every entry, including entries that have a spooky wording.
4. THE Copy_Table SHALL give each entry's spooky wording exactly the same set of named placeholders, written `{name}` (for example `{n}`), as the entry's day wording.
5. THE Cread_App SHALL take from the Copy_Table every interface string that a screen, Bottom_Sheet or Tab_Bar shows or gives as an accessibility label (headings, body lines, button and link labels, Done_Control and Confirm_Control texts, plates, stamps, tab labels, hints, error lines and announcements), excluding Repository_Layer data (book titles, author names, member names, notes, chat messages), the text of Bundled_Books and text the User types, so that no screen or component renders an interface string literal directly.
6. WHILE the Spooky_Theme is active, THE Cread_App SHALL render, starting from Seed_Data, the night Content_Variant of the three `.only-night` blocks of `index.html` in place of the day Content_Variant, with no element of the day Content_Variant on screen or exposed to screen readers: on the First_Book_Screen the options The Cask of Amontillado (Edgar Allan Poe, 10 min), The Masque of the Red Death (Edgar Allan Poe, 12 min) and The Yellow Wallpaper (Charlotte Perkins Gilman, 25 min); on the Library_Screen Up next shelf the 10 Spines Dracula, Frankenstein, House of Usher, Carmilla, The Vampyre, King in Yellow, The Phantom, The Beetle, Seven Stars and Otranto under the plate "Waiting · 10"; and on the Drawer_Screen for the Short reads drawer the 4 cards The Open Window, The Tell-Tale Heart, The Signal-Man and The Monkey's Paw; each in the order listed.
7. WHILE the Day_Theme is active, THE Cread_App SHALL render, starting from Seed_Data, the day Content_Variant of the same three blocks in place of the night Content_Variant, with no element of the night Content_Variant on screen or exposed to screen readers: on the First_Book_Screen the options The Happy Prince, Rip Van Winkle and The Tale of Peter Rabbit; on the Library_Screen Up next shelf the 9 Spines Dracula, Jane Eyre, Sherlock Holmes, Treasure Island, Oliver Twist, Wind in the Willows, Scarlet Letter, Emma and Little Women under the plate "Up next · 9"; and on the Drawer_Screen for the Short reads drawer the 4 cards The Cask of Amontillado, The Gift of the Magi, The Masque of the Red Death and The Monkey's Paw; each in the order listed.
8. WHILE the Spooky_Theme is active, THE Copy_Table SHALL return the day wording of each entry that has no spooky wording.
9. WHEN the Cread_App looks up an entry with a value for each of the entry's named placeholders, THE Copy_Table SHALL return the active theme's wording with every placeholder replaced by its value, leaving no `{name}` text in the result.
10. WHEN the Cread_App applies a theme change (at the moment set by Requirement 4.4, 4.5 or 4.6), THE Cread_App SHALL show the new theme's Copy_Table wordings and Content_Variants on the open screen and on every screen kept in the navigation history, without a relaunch and without the User leaving the open screen.

### Requirement 6: Typography and font loading

**User Story:** As a reader, I want the Prototype's typefaces on my phone, so that headings, interface text and book text read as designed.

#### Acceptance Criteria

1. THE Font_Loader SHALL bundle and load the 18 Font_Faces in the Google Fonts link of the Prototype's `index.html` (Orbitron 500, 700 and 800; Montserrat 500, 600 and 700; Literata 400 and 600; Lexend 400 and 600; Atkinson Hyperlegible 400 and 700; Cinzel 600, 700, 800 and 900; Cinzel Decorative 700 and 900), plus Literata 400 Italic for the Prototype's one italic style (`.scrap`, used on the Quests_Screen, Note_Screen and Swap_Offer_Screen).
2. THE Theme_System SHALL draw the typed role on both iOS and Android in one bundled monospace typewriter font (slab serifs, every glyph the same advance width) with Font_Faces at weights 400 and 700, because Courier New (the Prototype's `--typed` font) is absent on Android.
3. THE Font_Loader SHALL register each bundled Font_Face under its own font family name, so that iOS and Android draw every weight and the italic from its own font file, with no synthesised bold or slant.
4. THE Theme_System SHALL define one text style token for each distinct text style that the Prototype's CSS applies on the 52 screens, each assigned to a role (display from `--display`, interface from `--ui`, reading from `--book`, typed from `--typed`, wordmark from `.wordmark`) and holding family, weight, font style, size, line height, letter spacing and text transform as the CSS cascade computes them, with 1 CSS px taken as 1 pt, letter spacing in em and unitless line heights multiplied by the font size, and no line height where the CSS sets none (for example the `.btn` label: display, 700, 14.5 pt, letter spacing 0.435 pt; the day wordmark: Orbitron 800, 44 pt, letter spacing 6.16 pt).
5. WHILE the Spooky_Theme is active, THE Theme_System SHALL set every display-role text style in Cinzel, at the Cinzel weight that 6.9 resolves from that style's weight.
6. WHILE the Spooky_Theme is active, THE Theme_System SHALL draw the wordmark in Cinzel Decorative 900 at 50 pt with 5 pt letter spacing and both text shadows of `.spooky .wordmark` in `app.css`: an orange glow with a 22 pt blur, no offset and 50 % opacity, and a black shadow 3 pt below the text with no blur.
7. IF a bundled Font_Face fails to load, or has not loaded 5 seconds after the Cread_App starts, THEN THE Cread_App SHALL open its first screen and draw the text that uses that Font_Face in the platform default font at the same weight and style, while text in every Font_Face that loaded keeps its bundled font.
8. WHILE the Spooky_Theme is active, THE Theme_System SHALL apply every font size, letter spacing and line height override that the "spooky mode" section of `app.css` sets for phone-screen selectors (every selector in the rules after the comment "after dark the display type is Cinzel" except the board page's `.board-head`, `.group-head`, `.shot-head` and `.jump`), including titles 27 pt, block heads and `.nav2` headings 20 pt with 0.4 pt letter spacing, buttons 15.5 pt with 0.62 pt letter spacing, stats 24 pt, and onboarding headings (`.ob h2`) 25 pt with a 28.75 pt line height.
9. IF a text style asks for a weight that is not bundled for its family, THEN THE Theme_System SHALL use the bundled weight that CSS font matching picks: for a weight from 400 to 500, the nearest heavier weight up to 500, else the nearest lighter, else the nearest heavier; for a weight above 500, the nearest heavier, else the nearest lighter; for a weight below 400, the nearest lighter, else the nearest heavier (for example Literata 700 → 600, Literata 500 → 400, Cinzel 500 → 600, Atkinson Hyperlegible 600 → 700).
10. IF a bundled Font_Face fails to load, or has not loaded 5 seconds after the Cread_App starts, THEN THE Font_Loader SHALL log one warning per such Font_Face naming its family, weight and style.

### Requirement 7: Icons and vector art

**User Story:** As a reader, I want the same icons and drawings as the Prototype, so that the screens are recognisably Cread.

#### Acceptance Criteria

1. THE Icon_Set SHALL provide one icon for each of the 43 `<symbol>` elements in the hidden SVG sheet at the start of `<body>` in `index.html` (`i-arrow-down` through `i-x`), drawn from that symbol's Phosphor fill-weight path data with its 256 × 256 viewBox unchanged.
2. THE Icon_Set SHALL draw each icon as a square whose width and height in pt equal the font size of the icon's context: the `font-size` that the Prototype's CSS sets for `.i` in that context (for example 20 pt in buttons, 24 pt in Tab_Bar tabs, 26 pt in the Reader_Menu_Screen actions), or the font size of the surrounding text where the CSS sets none.
3. THE Cread_App SHALL draw the following Vector_Art with `react-native-svg`, keeping each source's path data, viewBox and gradient stops unchanged: the skull (`SKULL`), the bookend (`BOOKEND`) and the flying bat (`BAT`) from `spooky.js`; the night room arch's bats and hanging spider (`svg.bats`) and the two swap-slip signatures (`svg.sig`) from `index.html`; and the binder's Ornaments from `app.css` (`--orn-a`, `--orn-b` and `--orn-c`, and the Spooky_Theme tools `--orn-na`, `--orn-nb` and `--orn-nc`).
4. THE Cread_App SHALL hide every icon and every Vector_Art drawing from screen readers in every context, including icon-only controls, so that the screen reader reads only the label of the enclosing control or text (Requirement 72.1).
5. THE Icon_Set SHALL fill each icon with the active theme's text colour for the icon's context, or, where the Prototype's CSS sets a colour for `.i` in that context, with that colour from the Theme_System (for example `ember` for `.streak .i`, `gold` for `.rule .i`).
6. THE Cread_App SHALL draw the cobwebs as React Native Skia paths from TypeScript ports of `cornerWeb()` and `drape()` in `spooky.js`, and the spiders and the goal moon with `react-native-svg` from TypeScript ports of `spider()` and `moon()` in `spooky.js`, where each port, given the same arguments and the same sequence of random numbers, returns the same path data, circles, viewBox and size as the Prototype function, apart from generated element ids.
7. IF a component requests an icon by a name that is not one of the 43 symbol ids with the `i-` prefix removed (for example `caret-left` is valid and `caret-up` is not), THEN `npx tsc --noEmit` SHALL report a type error at that request.

### Requirement 8: Baked textures

**User Story:** As a developer, I want the Prototype's noise textures as images, so that the paper, wood, plaster and fog look the same on every phone without running SVG filters.

#### Acceptance Criteria

1. THE Texture_Baker SHALL render each of the seven `feTurbulence` textures of the Prototype in headless Chrome directly at its CSS tile size times the scale, with no resampling after the render: the fine-grain textures `--grain` (160 × 160 pt), `--grain-soft` (160 × 160 pt) and `--wood` (320 × 160 pt) in `app.css` and `--flow` (140 × 14 pt) in `spooky.css` at 2x and at 3x; the large, soft textures `--tex` (420 × 420 pt) in `app.css` and `--plaster` (300 × 300 pt) and `--fog` (900 × 320 pt, as the floor fog image of 8.9) in `spooky.css` at 1x only; and the Checkpoint_Screen stage fog image of 8.9 (700 × 150 pt) at 1x; 12 PNGs in all (for example, `--grain` at 320 × 320 px and 480 × 480 px, and `--tex` at 420 × 420 px).
2. THE Texture_Baker SHALL render every filter layer of a texture's SVG definition (two layers for `--tex` and `--plaster`, one layer for each other texture) with that layer's noise type, seed, base frequency, octave count and colour matrix, composited in source order at the layer's opacity (0.25 for the second `--plaster` layer, 1 for every other layer), with headless Chrome as its renderer, so that no premultiplied RGBA channel of any pixel of a baked PNG differs by more than 3 on a 0–255 scale from a headless Chrome screenshot of the same SVG drawn at the same size and scale (with the mask of 8.9 applied for the two fog images).
3. THE Texture_Set SHALL tile seamlessly, as `stitchTiles="stitch"` on every source layer provides, so that in each PNG the mean absolute per-channel difference between the last and the first pixel column is at most 1.5 times the mean absolute difference between neighbouring columns inside the image, and, in each PNG other than the two fog images (which repeat horizontally only and carry their vertical fade, 8.9), the mean absolute per-channel difference between the last and the first pixel row is at most 1.5 times the mean absolute difference between neighbouring rows inside the image.
4. THE Texture_Baker SHALL be a script in `cread/scripts/` that regenerates the whole Texture_Set and the whole Seal_Image_Set from the Prototype's source files with one command.
5. THE Cread_App SHALL draw each Texture_Set image with React Native's image repeat mode, each tile at its CSS tile size in points, in both themes, at these places: `--tex` behind every screen except the four dark screens (Lapsed_Screen, Reader_Menu_Screen, Checkpoint_Screen and Chapter_Done_Screen, `.phone.dark` in the Prototype) and on the three page previews of the Reader_Menu_Screen; `--grain` on Faceouts and on Spines without a cloth colour; `--grain-soft` on Spines with a cloth colour (`.spine.tinted`); `--wood` on Ledges and on the Library_Screen's drawer cabinet and its drawers; using, for each texture baked at 2x and 3x (8.1), the 3x PNG on devices with a pixel ratio above 2 and the 2x PNG otherwise, and, for each texture baked at 1x, its 1x PNG on every device.
6. THE Cread_App SHALL draw each lit Wax_Seal from the Seal_Image_Set image of the seal's emblem, tone, size and ragged-edge variant, at the scale chosen as in 8.5, giving the seal at zero-based position n in a row or grid of seals variant n mod 4 (as `app.js` lights the Friend_Screen's seals), a seal shown on its own variant 0, and the First exchange seal on the Swap_Done_Screen variant 1 (`wax-moss-1` in `app.js`).
7. THE Cread_App SHALL ship only the image files that a screen, a component or a Seed_Data record references, so that the app bundle leaves out `design/img/shelf skull.jpg` (the reference photograph named in a `spooky.js` comment) and `design/img/kafka.png` (referenced nowhere in the Prototype).
8. THE Texture_Baker SHALL render the Seal_Image_Set in headless Chrome with the Prototype's wax lighting filter (`waxFilter` in `app.js`) applied to the `.seal.lit` height map, as one PNG for each combination of the 24 seal emblems of the Seals_Screen, the three tones of `WAX` in `app.js` (red, gold and moss), the four ragged-edge variants (warp seeds 3, 10, 17 and 24 with bump seeds 4, 11, 18 and 25), the two seal sizes (60 pt with a 25 pt emblem, and 46 pt with a 19 pt emblem for `.seal.sm`) and the two scales (2x and 3x), 1,152 PNGs in all, each covering the filter's whole region (170 % of the seal's width and height, centred on the seal, rounded up to whole pixels) and within the tolerance of 8.2 of a headless Chrome screenshot of the same lit seal.
9. WHILE the Spooky_Theme is active, THE Cread_App SHALL also draw `--plaster` repeated at 300 × 300 pt on every Niche; the floor fog image, which the Texture_Baker bakes from `--fog` with the floor fog's top-to-bottom fade (`linear-gradient(transparent,#000 70%)` in `spooky.css`) multiplied into its alpha, repeated horizontally at 900 pt wide and stretched to the full layer height on the floor fog layer (Requirement 66); the stage fog image, which the Texture_Baker bakes from `--fog` drawn at 700 × 150 pt with the stage fog's own mask (`linear-gradient(transparent,#000 55%,transparent)` in `spooky.css`) multiplied into its alpha, repeated horizontally at 700 pt wide on the Checkpoint_Screen's 150 pt stage fog strip; both fog images drawn with no runtime mask; `--flow` repeated horizontally at 140 pt wide and the full fill height on every progress-bar and race-groove fill that the Liquid_Renderer is not drawing (70.11); and `--tex` behind the Aids_Screen preview while the parchment paper is chosen.
10. IF the Texture_Baker cannot find or parse the SVG definition of a texture listed in 8.1 or the `waxFilter` definition in `app.js`, THEN THE Texture_Baker SHALL stop with a failure exit status and a message naming the missing definition, and SHALL leave every existing Texture_Set and Seal_Image_Set file unchanged.

### Requirement 9: Shared controls

**User Story:** As a developer, I want one component for each Prototype control, so that every screen uses the same buttons, fields and toggles.

#### Acceptance Criteria

1. THE Cread_App SHALL provide one component for each Prototype control: buttons (`btn-coal`, `btn-cream`, `btn-ghost`, `btn-bad`), small buttons (`btn-sm`, `btn-sm coal`), icon buttons (`icon-btn`, `icon-btn pb`), text links (`textlink`), fields with label and hint (`field`), password fields with show and hide (`pw`), search fields (`search`), segmented controls (`seg`), option lists (`opts` / `opt`), toggle rows (`tog`), switches (`switch`), reader chips (`pick-chip`), steppers (`step`), setting rows (`set`), list rows (`row`), stat grids (`stats` / `stat`), pips (`pips`), eyebrows (`eyebrow`) and block heads (`block-head`).
2. WHEN the User presses a coal, cream or bad button (`btn-coal`, `btn-cream`, `btn-bad`) or a small button (`btn-sm`, `btn-sm coal`), THE Cread_App SHALL, for as long as the finger is down, draw the button 3 pt below its resting position with its 3 pt ledge shadow reduced to 0 pt and, on coal, cream and bad buttons, its drop shadow reduced from 7 pt offset and 12 pt blur to 2 pt offset and 4 pt blur, as in the `:active` rules of `app.css`, moving over 120 ms and without moving any other element on the screen.
3. WHILE a button is unavailable (`aria-disabled` in the Prototype, for example "Stamp my card" while the chosen name is taken), THE Cread_App SHALL draw the button in its resting position at saturation 0.5 and brightness 0.85.
4. WHEN the User presses an option in an option list (`opts`) or a segment in a segmented control (`seg`), THE Cread_App SHALL mark the pressed one as selected and every other option or segment in the same group as not selected, so that exactly one is selected after the press, including when the pressed one was already selected.
5. WHILE the password in a password field is hidden, WHEN the User presses the field's password button, THE Cread_App SHALL show the password as plain text with the entered text unchanged, change the button's icon to "eye-slash" and change its accessibility label to "Hide password".
6. THE Cread_App SHALL show, in the output area of each option list whose options carry hint lines (the `data-say` texts of the Goal_Screen goal options and the Reminder_Screen time options), the hint line of the option currently selected: on the Goal_Screen in the hint line under the options, and on the Reminder_Screen in the notification preview line "Cread · {time}"; the screen-reader announcement of each change is Requirement 72.5.
7. THE Cread_App SHALL give every control a touch area of at least 44 × 44 pt, extending the area equally on each side beyond the drawn shape where the drawing is smaller (for example the 38 pt tall segments of a segmented control).
8. WHILE a button is disabled after its Done_Control action, THE Cread_App SHALL draw a full button 3 pt below its resting position at saturation 0.5 and brightness 0.9, and a small button 3 pt below its resting position with its ledge shadow at 0 pt, at saturation 0.5 and brightness 0.8.
9. WHILE a button is unavailable or disabled, THE Cread_App SHALL ignore presses on it, showing no press movement and performing no action, navigation or label change.
10. WHILE the password in a password field is shown, WHEN the User presses the field's password button, THE Cread_App SHALL hide the password with the entered text unchanged, change the button's icon back to "eye" and change its accessibility label back to "Show password".
11. WHEN the User presses a toggle row (`tog`), a switch (`switch`) or a reader chip (`pick-chip`) that is not a Done_Control, THE Cread_App SHALL flip that control between on and off (selected and not selected for a reader chip) and leave every other control in the same group unchanged.
12. WHEN the User presses a ghost button, an icon button, a segment, an option or a reader chip, THE Cread_App SHALL, for as long as the finger is down, show the press feedback of the control's `:active` rule in `app.css`: a ghost button 2 pt below its resting position with its fill opacity raised from 7 % to 16 %, an icon button scaled to 0.92, a segment or reader chip scaled to 0.96, and an option scaled to 0.985.

### Requirement 10: In-place confirmation and second tap

**User Story:** As a reader, I want one-tap actions to confirm themselves and irreversible actions to ask once more, so that I see what happened and cannot leave or block someone by accident.

#### Acceptance Criteria

1. WHEN the User presses a Done_Control that is not a Confirm_Control, THE Cread_App SHALL put the control in the Done_State, showing its confirmation text from the Copy_Table (the Prototype's `data-done` text, for example "Invite link copied", "Request sent", "On your shelf"), at once when the action makes no Repository_Layer call and as criterion 7 states when it does.
2. WHEN the User presses a Confirm_Control that is not Armed, THE Cread_App SHALL change the control's label to its confirm text (for example "Tap again to leave Night Shift") and make the control Armed, without performing the action or calling the Repository_Layer.
3. WHEN the User presses an Armed Confirm_Control, THE Cread_App SHALL perform the action and put the control in the Done_State with its confirmation text as criterion 7 states, except for "Remove from my shelf", which on success removes the book and closes the Own_Book_Sheet without showing a confirmation text (56.4).
4. WHEN the screen or Bottom_Sheet holding an Armed Confirm_Control closes (by its Close or Done button, a tap above the Bottom_Sheet, or the platform back gesture or button) or stops being shown (another screen opens over it or the User switches tab), THE Cread_App SHALL return the control to its first label and un-Armed state.
5. THE Cread_App SHALL use a Confirm_Control for exactly these six controls: "Leave the club" on the Members_Screen, "Remove from friends" and "Block {name}" on the Friend_Sheet, "Call off this swap" and "Block {name}" on the Chat_Sheet, and "Remove from my shelf" on the Own_Book_Sheet; and a Done_Control that acts on the first press for every other control with a confirmation text, including "Report {name}" on the Friend_Sheet and the Chat_Sheet.
6. WHEN the User presses "Delete my account" on the Account_Screen, THE Cread_App SHALL open the Delete_Sheet (65.7) without changing any Repository_Layer or Local_Store data, leaving the Delete_Sheet's "Delete everything" button (65.8) as the only control that deletes the account.
7. WHEN a Done_Control's action calls the Repository_Layer, THE Cread_App SHALL show the confirmation text and put the control in the Done_State only after the call succeeds, not at the moment the User presses the control.
8. IF a Done_Control's Repository_Layer call fails (for example with the Mock_Backend's `unavailable` error, 76.2), THEN THE Cread_App SHALL return the control to its first label, enabled and un-Armed, and keep every screen showing the data as it was before the press.
9. WHILE a Done_Control's Repository_Layer call is pending, THE Cread_App SHALL keep the control's current label (the first label, or the confirm text for an Armed Confirm_Control) and ignore further presses on the control, so that one press makes at most one Repository_Layer call.
10. WHILE a Confirm_Control is Armed, THE Cread_App SHALL keep the control Armed, with no time limit and through presses on other controls of the same screen or Bottom_Sheet, until the User presses it again (criterion 3) or criterion 4 resets it.
11. IF a Done_Control's Repository_Layer call fails, THEN THE Cread_App SHALL show one error line from the Copy_Table directly under the control, stating that the action did not go through, in the `bad` colour token and announced to screen readers, until the User next presses the control or the screen or Bottom_Sheet holding it closes.

### Requirement 11: Library cards, stamps and wax seals

**User Story:** As a reader, I want my account, my finished books and my swaps to look like library cards with ink stamps and wax seals, so that the app feels like a real reading room.

#### Acceptance Criteria

1. THE Library_Card SHALL draw the Prototype's `.libcard` with these properties: `#efe2c8` stock with the `.libcard` text colour; an 8 pt corner radius; padding of 14 pt at the top and 16 pt at the sides and bottom; body text in the typed role at weight 400 and 13.5 pt on a 20.25 pt line height; and the three shadow layers of `.libcard` in `app.css` (3.3). The head line (`.lc-head`) SHALL be in the typed role at weight 700 and 11.5 pt with 1.61 pt (0.14 em) letter spacing, in the capitals the Copy_Table holds, 6 pt above a 1.5 pt `#b5452c` rule that sits 12 pt above the card's next content. Each card SHALL be rotated by its angle in `app.css`, with negative angles anticlockwise: −0.5° for each odd-numbered index card in a list and +0.4° for each even-numbered one, −1.2° for the finished card, −0.8° for the exchange slip, and 0° for the reader card and the borrow card.
2. WHERE a Library_Card has ruled lines (the borrow card, the finished card and the exchange slip), THE Library_Card SHALL draw a 1 pt line in `rgba(60,90,130,.28)` along the bottom of every 28 pt row of the ruled area. The ruled area SHALL start 10 pt below the content above it, or 12 pt on the exchange slip. Each ruled entry SHALL be set on a 28 pt line height, be at least one row tall, and have its content centred vertically in its row.
3. THE Stamp SHALL draw its text upper-cased on one unwrapped line in the typed role at weight 700, inside a border in the Stamp's ink with a 4 pt corner radius, with the whole Stamp at 0.88 opacity. Red Stamps (`#9c3a26`) and blue Stamps (`#2c4a73`) SHALL be drawn at 11.5 pt with a 16.1 pt line height, 0.69 pt (0.06 em) letter spacing, a 2 pt border and padding of 1 pt top and bottom and 7 pt left and right, rotated −3° (red) or +2° (blue). A big Stamp (`.stamp.big`) SHALL be drawn in the red ink at 17 pt with a 23.8 pt line height, 1.02 pt letter spacing, a 3 pt border and padding of 5 pt top and bottom and 12 pt left and right, rotated −7°.
4. THE Wax_Seal SHALL draw every seal that 11.5 does not draw unpressed as its lit image from the Seal_Image_Set (8.6), in its tone and with its emblem. This includes the in-progress seals on the Streak_Screen's next-seal row and the Quests_Screen's month seal. The tone SHALL be red for a `.seal` with no tone class, gold for `.gold` and moss for `.moss`. The layout box SHALL be 60 × 60 pt with a 25 pt emblem, or 46 × 46 pt with a 19 pt emblem where the Prototype uses `.seal.sm` (those two in-progress seals). The image SHALL be centred on the layout box at 1.7 times its width and height (102 pt or 78.2 pt square), so that the ragged edge and shadow extend past the box without changing the layout.
5. WHILE a Wax_Seal stands for a seal the User has not earned on the Profile_Screen or the Seals_Screen, or for the First exchange seal on the Swap_Done_Screen before both handovers are recorded (59.11), THE Wax_Seal SHALL draw the unpressed look of `.seal.off` and no Seal_Image_Set image. The unpressed look is the seal's layout box with the irregular round outline of `.seal` (corner radii 47 % 53 % 50 % 50 % / 52 % 48 % 54 % 46 %), filled with the `pf-rgb` colour at 7 % opacity, with the `--press` shadow, and with the emblem icon (25 pt, or 19 pt for `.seal.sm`) in the `ink-rgb` colour at 38 % opacity.
6. WHILE the Motion_Policy is off, WHEN the Swap_Done_Screen thumps its big Stamp (59.6, 59.11), THE Cread_App SHALL scale the Stamp about its centre from 2.6 to 1 and fade it from opacity 0 to 0.88 over 340 ms on the easing curve cubic-bezier(0.3, 1.5, 0.5, 1), keeping its −7° rotation. For 59.6 the animation SHALL start 2.3 s after the screen opens, with the Stamp held at scale 2.6 and opacity 0 until then. For 59.11 it SHALL start in the frame in which the Stamp's text changes to "Exchanged" (spooky "Sealed").
7. WHILE the Motion_Policy is on, WHEN the Swap_Done_Screen would thump its big Stamp (59.6, 59.11), THE Cread_App SHALL draw the Stamp at rest (scale 1, opacity 0.88, rotated −7°) with its current text in every frame, including the screen's first frame and the frame in which the text changes for 59.11.
8. WHILE the Spooky_Theme is active, THE Library_Card SHALL draw the whole card and everything on it (text, rules, Stamps, covers, avatars and signatures) through the `.spooky .libcard` filter of `app.css`: 30 % sepia followed by brightness 0.86, applied to the card's colours as a browser applies `filter: sepia(.3) brightness(.86)`.
9. WHILE the Spooky_Theme is active, THE Cread_App SHALL draw a blue Stamp placed directly in a list row (`.row>.stamp.blue`, for example "Friend" on the Their_Shelf_Screen and "Waiting" on the Races_Screen) with its text and border in the night blue of `.spooky .row>.stamp.blue` in `app.css`, in place of `#2c4a73`.

### Requirement 12: Candle

**User Story:** As a reader, I want my streak shown as a candle that burns down through the day, so that I can see at a glance whether tonight's reading is still to come.

#### Acceptance Criteria

1. THE Candle SHALL draw the Prototype's `.candle`: a wax column 46 pt wide, 150 pt high on the Welcome_Screen and Streak_Screen and 112 pt high on the Lapsed_Screen and Chapter_Done_Screen, with corner radii of 7 pt at the top and 3 pt at the bottom; a 1.5 pt dashed outline of the whole column that shows only above the wax (the burned part); a 3 × 10 pt wick rising 9 pt above the wax's top edge; and, while the Candle is lit, an 18 × 32 pt flame centred over the wick with its base 6 pt above the wax's top edge (while the Liquid_Renderer draws the Candle, Requirement 70.4 replaces the outline, wick and flame placement).
2. WHILE the User's current streak is above 0 and today is not a Lit_Day, THE Candle on the Streak_Screen and the Chapter_Done_Screen SHALL draw a lit flame and set the wax height to the time left until the next local midnight on the Mock_Clock divided by the length of today, as a percentage of the column height rounded to the nearest whole percent (60 % at the Demo_Date), recomputed at least once every 60 s while the Candle is shown.
3. WHILE today is a Lit_Day, THE Candle on the Streak_Screen and the Chapter_Done_Screen SHALL draw the wax at 100 % of the column height with a lit flame, with the whole 18 × 32 pt flame visible inside the Streak_Screen's candle box.
4. WHILE the Candle is shown on the Lapsed_Screen, THE Candle SHALL draw the wax at 34 % of its 112 pt column (38 pt) with the wick and no flame, whatever today's pages read and the Mock_Clock time.
5. WHILE the Motion_Policy is off, THE Candle SHALL animate a lit flame with the Prototype's `flick` keyframes (0 % and 100 %: scale 1, rotate −1°; 25 %: scale 1.05 × 0.95, rotate 2°; 50 %: scale 0.96 × 1.06, rotate −2°; 75 %: scale 1.03 × 0.98, rotate 1°), pivoting on the flame's bottom centre, in a 3.2 s ease-in-out cycle repeated without end and changing only transform.
6. WHILE the Motion_Policy is on, THE Candle SHALL draw a lit flame upright at scale 1 with no rotation and no change over time.
7. THE Candle on the Streak_Screen, the Lapsed_Screen and the Chapter_Done_Screen SHALL stand on the Prototype's 92 × 12 pt dish centred under the column, and THE Candle on the Welcome_Screen SHALL have no dish.
8. THE Candle on the Welcome_Screen SHALL draw the wax at 72 % of the column height (108 pt) with a lit flame, independent of the Mock_Clock and of whether a User is signed in.
9. WHILE the User's current streak is 0 and today is not a Lit_Day, THE Candle on the Streak_Screen and the Chapter_Done_Screen SHALL draw the wax at 34 % of the column height with the wick and no flame, as on the Lapsed_Screen.

### Requirement 13: Shelves, plates and drawers

**User Story:** As a reader, I want my books on a real shelf in a debossed niche with wooden boards and brass plates, so that my library feels like furniture.

#### Acceptance Criteria

1. THE Niche SHALL draw the Prototype's recess: 176 pt high (170 pt where the Prototype marks the Niche `.short`, and 166 pt where it marks `.home`, which is the Today_Screen's "Your shelf" Niche and every plank of the Shelf_Screen's Covers view), a 6 pt `coal-rim` border on the top, left and right sides and none at the bottom, 16 pt top corner radii (0 pt for a Niche that follows a Ledge in the same bookcase), 14 pt padding on the left and right, the Prototype's inset top shadow, and, in the Day_Theme, the `pit` background darkening to black at 55 % opacity over its lowest 14 pt (68.4 sets the Spooky_Theme wall); its Spines, Faceouts and add slot stand bottom-aligned on its floor in one row, 3 pt apart plus each item's own margins.
2. WHILE the items in a Niche on a screen other than the Shelf_Screen are wider in total than the space between the Niche's 14 pt side paddings, THE Niche SHALL scroll its row sideways and, when a drag or fling comes to rest, SHALL settle at the nearest position where a Spine, Faceout or add slot starts 14 pt inside the rim, or at either end of the scroll range (the Shelf_Screen's Niches, which the Shelf_Layout fills to fit (32.5), do not scroll and show no shade).
3. THE Ledge SHALL draw a stained-wood board with the `--wood` texture under every Niche and under the welcome alcove. In the Day_Theme the board is 22 pt high, with 3 pt top and 7 pt bottom corner radii, and reaches 5 pt beyond the Niche on each side (6 pt beyond the welcome alcove); 68.4 sets the Spooky_Theme board. THE Ledge SHALL centre its Brass_Plate on the board where it has one (every Ledge under a Niche has one; the welcome alcove's Ledge has none): a gold plate with 2 pt corner radii and 2 pt × 10 pt padding, bearing its label on one line in the display font, bold, at 9.5 pt, in capitals with 0.1 em letter spacing.
4. WHERE a Brass_Plate is a link, THE Brass_Plate SHALL show the 8 pt caret-right icon 3 pt after its label, with padding of 2 pt top and bottom, 10 pt left and 5 pt right, and SHALL respond to touches on the plate and in an area reaching 12 pt above and below it and 14 pt to its left and right, enlarged equally on each side wherever that area is smaller than 44 × 44 pt (9.7).
5. THE Faceout SHALL draw the book's real cover image 132 pt high (122 pt in a `.home` Niche) at the image's own aspect ratio, with 2 pt left and 3 pt right corner radii, an 8 pt striped page block showing 6 pt to the right of the cover from 2 pt below its top down to its foot, the `--grain` sheen layer and a drop shadow cast 6 pt to the right. The Faceout stands with a 2 pt margin before it and a 10 pt margin after it (0 pt in the Shelf_Screen's Covers view). WHILE the User is reading the book at Canonical_Page p of its P pages, the Faceout SHALL also show a bookmark tab behind the cover: at least 36 pt wide and 24 pt tall, 8 pt in from the cover's right edge, rising 17 pt above the cover's top edge and showing round(100 × p / P) followed by "%" in the display font at 10.5 pt (26 % for Crime and Punishment at 112 of 430, 54 % for The Green Mummy at 160 of 295 and 3 % for Pride and Prejudice at 14 of 476 in Seed_Data). A Faceout of a book the User is not reading, as in the Shelf_Screen's Covers view, SHALL show no tab.
6. THE Cread_App SHALL draw an add slot in exactly the three places where the Prototype shows `.slot`: after the Faceouts in the Today_Screen's "Your shelf" Niche, labelled "Add a book"; first in the Library_Screen's Up next Niche, labelled "Add a book"; and first in the Exchange_Screen's paper shelf Niche, labelled "Add a paper book". Each add slot is 34 pt wide and 118 pt high, with 3 pt corner radii, a 2 pt dashed border in the Day_Theme `cream` colour at 30 % opacity in both themes, an 18 pt plus icon in `cream-2` at its centre and a 4 pt margin before it.
7. THE Cread_App SHALL draw the Welcome_Alcove (20.1) as an arched recess, not a Niche, 318 pt high, set 10 pt in from each side of the screen's content area and 4 pt below the content above it, with 150 pt top corner radii, a 7 pt `coal-rim` border without a bottom edge, 28 pt side padding, the `pit` background, the Prototype's inset top shadow, and a 240 pt round glow in `ember` at 30 % opacity (42 % in the Spooky_Theme) that fades out by 66 % of its radius and is centred 180 pt below the inside top of the rim. Standing on the alcove's floor, centred and 5 pt apart, in this order: Spines of Sleepy Hollow (30 × 134 pt), Time Machine (26 × 124 pt) and Dracula (34 × 142 pt); the Candle with 12 pt clear on each side; and Spines of Jane Eyre (30 × 128 pt) and Jekyll & Hyde (28 × 138 pt, leaning). These sizes are width × height and are used in place of the books' `BOOKS` sizes; each Spine keeps its `BOOKS` colours and Binding (Requirement 14). The alcove stands over a Ledge with no Brass_Plate, is hidden from screen readers, and none of its Spines responds to touch.
8. WHILE the User's finger is down on a catalogue drawer, THE Cread_App SHALL draw that drawer scaled to 1.01 about its centre, reaching that scale over 0.16 s on press and returning to 1 over 0.16 s on release. The press feedback SHALL change only the drawer's transform (71.6) and SHALL move no other element.
9. WHILE more than 12 pt of a scrolling Niche's row (criterion 2) lies hidden beyond one of its ends, THE Niche SHALL show a shade at that end: 40 pt wide, the full height inside the rim and flush with the rim's inner edge, running from black at 85 % opacity at the edge to transparent. The shade SHALL fade in or out over 0.2 s when the condition changes and SHALL pass touches through to the items under it. For example, the Library_Screen's Up next Niche, on first display, shows the right-end shade only.
10. THE Library_Screen SHALL draw the catalogue cabinet as a stained-wood case with the `--wood` texture, 14 pt corner radii and 9 pt padding, holding its 6 drawers in 2 equal columns and 3 rows 9 pt apart. Each drawer is 90 pt high, with 5 pt corner radii, the `--wood` texture and a bevelled inner panel inset 6 pt. Each drawer holds, centred as a group with 11 pt between them, a brass-framed label holder above a 46 × 17 pt brass cup pull with rounded top corners. The label holder has a 3 pt frame and 4 pt × 10 pt padding, shows the drawer's name in the typed font, bold, at 11 pt, in capitals with 0.04 em letter spacing, and has a 6 pt round brass rivet on each side, 4 pt clear of the frame.
11. THE Drawer_Screen SHALL stack its index cards 14 pt apart. Each odd-numbered card (1st, 3rd and so on) is rotated −0.5° about its centre and each even-numbered card +0.4°. Each card has 26 pt of bottom padding and a 12 pt punched hole, filled with the active theme's `paper` colour and an inset shadow, centred horizontally with its lower edge 8 pt above the card's bottom edge. The card's title is set in the typed font, bold, at 16 pt with a 1.3 line height, and is not underlined where it is a link (33.3).

### Requirement 14: Spines

**User Story:** As a reader, I want each spine to wear its own book's colours and binding, so that a shelf looks like a row of different real books.

#### Acceptance Criteria

1. THE Spine SHALL stand at the width and height in pt given for its book by `w` and `h` in `BOOKS` in `app.js` (except the Spines of the Welcome_Screen alcove and the Room_Screen arches, which take the `--w` and `--h` set on them in `index.html`, and the User's own paper books, which stand 32 × 146 pt as `#ownSpine` does), with the spine title (`t` in `BOOKS`, or the title typed for an own book) set on one line that reads top to bottom with its letters turned 90° clockwise.
2. THE Spine SHALL fill its cloth with the first colour of the book's `c` pair in `BOOKS` and draw its title, rules, label frame, lattice and Ornament in the second colour for a Catalogue_Book, and SHALL use the cloth and title colours stored with the book for a User's own paper book (57.8 to 57.10).
3. THE Spine SHALL draw the Binding given by `b` in `BOOKS` (cloth with bands when none is given) with that Binding's bands, rules, label and title type from the "bindings" section of `app.css`, stamping the book's Ornament (`orn` in `BOOKS`: `b` the rosette, `c` the lozenge, `0` none, the star when none is given) at 8 × 8 pt, centred across the Spine and filled in the title colour (the rosette keeps its dark centre), only where the Binding carries one: twice on `hubs` (top edge 16.5 pt below the Spine's top, bottom edge 17.5 pt above its foot), once on `gilt` (top edge 14 pt below the top) and once on `twin` (bottom edge 19.5 pt above the foot, on the second label), and on no other Binding.
4. THE Spine SHALL derive its label colour and title shadow from its cloth and title colours as `tint()` in `app.js` does: when the title colour's relative luminance is higher than the cloth's, a label of each cloth RGB channel × 0.72 and a black title shadow at 55 % opacity offset 1 pt down; otherwise a label of each cloth channel moved 22 % of the way to 255 and a white title shadow at 30 % opacity offset 0.7 pt down; with channels rounded to whole numbers, shadows unblurred, the label filled on cloth, `hubs`, `calf`, `lat` and `twin` (the twin's second label being 62 % label colour mixed with 38 % black), and the shadow on every Binding except `gilt`, which keeps the stamped two-shadow style of `.spine.b-gilt span`.
5. WHEN a Spine that shows its title is laid out, or its title changes, THE Spine SHALL start the title at its Binding's size (8.5 pt for `pb`, 9.5 pt for every other Binding) and reduce the size in 0.5 pt steps, to no less than 7.5 pt, while the title plus its label's end padding (6 pt at each end on `hubs` and `twin`, 5 pt on the others) is more than 1 pt longer than the label's maximum length, the label being the title's box whether filled or not and its maximum length being the Spine's height minus 40 pt on cloth, 76 pt on `hubs`, 50 pt on `calf`, 44 pt on `gilt`, 30 pt on `pb`, and 62 pt on `lat` and `twin`.
6. WHERE a Spine is marked to lean (Jekyll & Hyde in the Welcome_Screen alcove, the last Spine in each Room_Screen arch, and the book the Shelf_Layout leans under 32.3) and does not stand in a Niche ended with the Spooky_Theme bookend (68.5), THE Spine SHALL rotate 8° counter-clockwise about its bottom-right corner and take 16 pt of extra space on its left (in an ended Niche the Spine stands upright with no extra space, as `.spooky .niche.ended .spine.lean` in `spooky.css`).
7. WHERE a Spine is drawn inside a Room_Screen arch, THE Spine SHALL draw the book's cloth colour with the cloth-with-bands bands and rules in the title colour, and no title, no Ornament and none of the Binding listed in `BOOKS`, as `bindSpine(el, key, false)` and `.room .spine span` in the Prototype do.
8. WHILE the Spooky_Theme is active, THE Spine SHALL stamp the bat in place of the star, the moon in place of the rosette and the coffin in place of the lozenge, at the same sizes and positions as in 14.3 and in the title colour, with Spines whose `orn` is `0` still carrying no Ornament.
9. WHERE a Spine stands on a shelf of the User's finished books (a Finished Niche, or the Shelf_Screen showing the Finished shelf, including books lying flat in a pile), THE Spine SHALL draw the finished marker: a gold bead 8 pt across, centred across the Spine with its bottom edge 1.5 pt above the Spine's foot, shaded as `.spine.done i` in `app.css`.
10. WHERE a Spine stands for a book on the User's Paper_Shelf whose "Open to swap" setting is on, or is the Add_Own_Screen's Spine preview while its "Open to swap" toggle is on, THE Spine SHALL draw the open-to-swap dot: an orange bead 9 pt across in a 1.2 pt cream ring, centred across the Spine with its bottom edge 3 pt above the Spine's foot, shaded as `.spine.open i` in `app.css` (Other_Readers' Spines carry no dot).
11. IF a Spine's title is still longer than its label at 7.5 pt, THEN THE Spine SHALL keep the title on one line at 7.5 pt, starting at the label's top, and cut it off at the label's lower end with no ellipsis.

### Requirement 15: Spine colour extraction

**User Story:** As a reader who adds a book of my own, I want its spine coloured from the photo of its cover, so that my own book sits on the shelf like the others.

#### Acceptance Criteria

1. WHEN given a cover image, THE Spine_Colourist SHALL scale the part of the image from 4 % to 96 % of its width and from 3 % to 97 % of its height to 64 × 96 pixels, put each pixel with an alpha of at least 128 into the bin named by the top 5 bits of its red, green and blue values, and form Colour_Groups by taking the bins in descending order of pixel count (bins with equal counts in the order their first pixel appears, reading rows left to right from the top), adding each bin to the first-formed Colour_Group whose first bin's average colour lies at a Lab_Distance below 16 from the bin's average colour, or else starting a new Colour_Group with it.
2. WHEN the Colour_Groups of a cover image are formed, THE Spine_Colourist SHALL return as the cloth colour the colour of the Colour_Group with the largest share, taking the earliest-formed of those when several share the largest share.
3. WHEN the cloth colour is chosen, THE Spine_Colourist SHALL choose as the title colour the colour of the Colour_Group, other than the cloth's, that has a share of at least 0.004 and a Contrast_Ratio with the cloth of at least 1.5 and scores highest on √share × (0.25 + chroma / 30) × min(Contrast_Ratio, 2.5), where chroma is √(a² + b²) of the Colour_Group's Lab_Colour; on equal scores the Colour_Group with the larger share wins, then the earlier-formed one.
4. IF no Colour_Group qualifies as the title colour under 15.3, THEN THE Spine_Colourist SHALL use as the title colour cream (239, 230, 210) when its Contrast_Ratio with the cloth is higher than that of ink (28, 22, 17), and ink otherwise.
5. IF the title colour from 15.3 or 15.4 has a Contrast_Ratio with the cloth below 3.4, THEN THE Spine_Colourist SHALL change the title colour's Lab_Colour lightness in steps of 2, upward when the title colour's relative luminance is higher than the cloth's and downward otherwise, keeping the lightness within 0 to 100, keeping the title colour's starting a and b, and converting each step to sRGB with each channel clamped to 0–255, stopping at the first step whose Contrast_Ratio with the cloth is at least 3.4 or after the step that brings the lightness to 0 or 100.
6. WHEN the Spine_Colourist finds colours in a cover image, THE Spine_Colourist SHALL return a cloth colour and a title colour whose Contrast_Ratio, computed from the returned hex values, is at least 3.3 (the 3.4 of 15.5 less the most that rounding each channel in 15.10 can take away), or whose title colour has a red, green or blue value of 0 or 255, as every title colour does once 15.5 has brought its lightness to 0 or 100.
7. THE Spine_Colourist SHALL return the same result on every call given the same image file on the same platform.
8. WHEN the Test_Suite runs the Spine_Colourist on the cover file of each of the 47 entries in `BOOKS` in `app.js` (`design/img/<key>.jpg`, or `.png` where the entry sets `x: 'png'`), THE Spine_Colourist SHALL return, for at least 43 of the 47 covers, a cloth colour and a title colour that are both within a Lab_Distance of 10 of that entry's `c` values.
9. THE Spine_Colourist SHALL decode JPEG and PNG images with React Native Skia, read their pixels back through Skia, and compute their colours on iOS and Android with no network connection.
10. WHEN the Spine_Colourist finds colours in a cover image, THE Spine_Colourist SHALL write each colour as a 7-character lower-case hex string `#rrggbb`, clamping each channel to 0–255 and rounding it to the nearest whole number.
11. IF the Spine_Colourist cannot decode the image it is given, or no pixel of its 64 × 96 sample has an alpha of at least 128, THEN THE Spine_Colourist SHALL return a result stating that no colours were found, with no cloth or title colour.
12. IF the Spine_Colourist finds no colours in a picture the User takes or attaches on the Add_Own_Screen, THEN THE Add_Own_Screen SHALL keep the Spine preview in the cloth and title colours it showed before that picture.
13. WHEN the Spine_Colourist is given the picture a User took or attached on the Add_Own_Screen, THE Spine_Colourist SHALL take the uncropped picture as its input image, in its full pixel area as 15.1 defines, decoding it in the picture's own format (JPEG, PNG or HEIC), whatever its pixel size, and taking the 64 × 96 sample of 15.1 from it, where scaling the picture down while decoding is allowed provided the sample still follows 15.1.

### Requirement 16: Navigation structure

**User Story:** As a reader, I want the screens organised as in the Prototype, with the tab bar where the Prototype shows it, so that I always know where I am.

#### Acceptance Criteria

1. THE Navigator SHALL define exactly one typed route for each of the 52 screens, and no screen route other than these 52 and the development-only Screen_Gallery.
2. THE Navigator SHALL group the Welcome_Screen to the First_Book_Screen (01 to 09) as the onboarding flow and show these 9 screens without the Tab_Bar, also when the Card_Screen, Goal_Screen or Reminder_Screen is opened in edit mode from the Settings_Screen (Requirement 26).
3. THE Tab_Bar SHALL show four tabs in this order: Today (castle-turret icon), Library (books icon), Races (sword icon) and Club (users-three icon), drawing the tab marked current as its icon with its label beside it in the `.tab.on` style of `app.css` and every other tab as its icon alone, with each tab's label kept as its accessibility label.
4. WHILE the Spooky_Theme is active, THE Tab_Bar SHALL label the Today tab "Tonight", as both its visible label and its accessibility label.
5. THE Navigator SHALL show the Tab_Bar, with the tab named below marked current whichever screen the User came from, on exactly these 19 screens: Today on the Today_Screen; Library on the Library_Screen, Shelf_Screen, Drawer_Screen, Book_Screen, Exchange_Screen, Their_Shelf_Screen, Swap_Offer_Screen and Swap_Done_Screen; Races on the Races_Screen, Race_End_Screen and League_Screen; Club on the Club_Screen, Note_Screen, Members_Screen, Find_Screen, New_Club_Screen, Read_Along_Screen and Friend_Screen.
6. THE Navigator SHALL show the other 33 screens full screen, without the Tab_Bar.
7. WHEN the User presses a tab, including the tab marked current on a screen that is not that tab's root screen, THE Navigator SHALL open that tab's root screen: Today_Screen, Library_Screen, Races_Screen or Club_Screen.
8. WHEN the User presses a Back control, uses the iOS edge-swipe back gesture or presses the Android back button on a screen that has a previous screen in the Navigation_History, THE Navigator SHALL remove the current screen from the Navigation_History and show the previous screen with the scroll position and entered text it had when the User left it.
9. WHEN the User presses a Back control or the Android back button on a screen that has no previous screen in the Navigation_History (for example a screen opened from the Screen_Gallery), THE Navigator SHALL open the Back target that the Flow_Map lists for that screen (for example the Library_Screen from the Book_Screen and the Club_Screen from the Note_Screen).
10. WHILE a Bottom_Sheet is open, WHEN the User presses the Android back button, THE Navigator SHALL close the Bottom_Sheet and keep the current screen open, so that leaving the screen takes a second press.
11. WHEN the Cread_App launches, THE Navigator SHALL open the Today_Screen as the first screen for a session in the Local_Store that is signed in with onboarding finished, and the Welcome_Screen for every other session, including a session that is signed in with onboarding unfinished and a session store started from its defaults after a failed or unfinished load (78.4, 3.8).
12. WHEN the Navigator opens a screen because the session has just become signed in with onboarding finished (21.7, 25.3, 25.4) or has just been cleared (63.6, 65.8), THE Navigator SHALL clear the Navigation_History, so that no Back control, edge-swipe or Android back press from the opened screen reaches a screen shown before that change.
13. IF the User presses the Android back button on a screen that has no previous screen in the Navigation_History and no Back target in the Flow_Map, THEN THE Navigator SHALL go to that screen's fallback: the Today_Screen from the Library_Screen, Lapsed_Screen, Reader_Screen, Reader_Menu_Screen, Aids_Screen, Checkpoint_Screen, Chapter_Done_Screen, Finished_Screen, Races_Screen and Club_Screen, and the Android home screen, with the Cread_App left running in the background, from the Today_Screen and the Welcome_Screen.
14. WHEN a control or tab opens a screen that is already in the Navigation_History with the same subject, including the current screen, THE Navigator SHALL return to that earlier entry and remove every entry after it, adding no second entry, so that, for example, the "Swap no. 0007" link on a Swap_Chat_Screen opened from the Swap_Done_Screen returns to that Swap_Done_Screen, whose Back control then leads where it led before.

### Requirement 17: Flow map conformance

**User Story:** As the product owner, I want every control to lead where the flow map says, so that the app's journeys are the ones I designed.

#### Acceptance Criteria

1. WHEN the User presses a Flow_Map_Control that the Flow_Map lists with a target screen, other than a Back control (a row the Flow_Map labels exactly "Back", which follows Requirement 16; "Back to the page" is not a Back control), THE Navigator SHALL open that target screen for the item the control shows or names, where it has one (a book, chapter, page, note, reader, club or Swap; for example the Book_Screen for Dracula from the Dracula Spine), except where a screen requirement gives the control another target in the current state (26.3 in edit mode, 55.3 for a friend with an open request to the User) or keeps the User on the screen (9.9, 21.8, 34.8).
2. WHEN the User presses a Flow_Map_Control that the Flow_Map lists as opening a sheet (the club name button "Night Shift" on the Club_Screen, "More about {name}" on the Friend_Screen, "Swap options, report or block" and "Propose a meet-up" on the Swap_Chat_Screen, and "Delete my account" on the Account_Screen), THE Cread_App SHALL open the listed Bottom_Sheet over the current screen and leave the Navigation_History unchanged.
3. WHEN the User presses a Flow_Map_Control that the Flow_Map lists as an action with no target screen, THE Cread_App SHALL perform the action that the screen requirements give for that control without opening another of the 52 screens and with the Navigation_History unchanged, opening at most a Bottom_Sheet or a Device_Services camera or image picker view over the current screen.
4. WHEN the User presses a Flow_Map_Control that opens a target screen and also performs an action, whether the Flow_Map marks it "(and an action)" or a screen requirement gives it one (for example "Create account", 21.4; "Log in", 21.7; "Stamp my card", 22.11; "Start reading", 25.3; "Put it on my shelf", 57.5 and 57.10), THE Cread_App SHALL perform the action at most once per press, ignoring presses on the control while the action is pending, and SHALL open the target screen only after the action has succeeded.
5. WHEN the User turns forward (by swipe, 37.2, or the "Next page" screen-reader action, 37.3) from the last Screen_Page of a chapter other than the book's last chapter, and that turn does not open the Checkpoint_Screen (37.8), THE Navigator SHALL open the Chapter_Done_Screen for that chapter on every such turn, including a reread, taking chapters as the Text_Pipeline divides the book (a book with no chapter divisions is one chapter).
6. WHEN the User turns forward (37.2, 37.3) from the last Screen_Page of a Bundled_Book, and that turn does not open the Checkpoint_Screen (37.8), THE Navigator SHALL open the Finished_Screen for that book on every such turn.
7. WHEN the User presses a control inside a Bottom_Sheet that opens another screen ("Start a club" and "Find clubs to join" on the Club_Sheet, "Delete everything" on the Delete_Sheet), THE Cread_App SHALL close the Bottom_Sheet when the Navigator opens that screen (after the action has succeeded, criterion 4), so that the Bottom_Sheet is closed when the User returns to the screen that held it.
8. IF the action of a control under criterion 4 fails (a Repository_Layer call rejects, for example with the Mock_Backend's `unavailable` error, 76.2, or a Local_Store write fails), THEN THE Cread_App SHALL keep the current screen and any Bottom_Sheet holding the control open, with every entered value and selection unchanged and every screen showing the data as it was before the press, re-enable the control, and show the error line of 10.11 under the control, or the failure text that a screen requirement gives for that failure (for example 21.8).
9. WHEN a Flow_Map_Control opens a Reader_Screen that is already in the Navigation_History (16.14), THE Navigator SHALL move that Reader_Screen to the page or chapter the control names (for example "Back to the page" on the Reader_Menu_Screen).

### Requirement 18: Bottom sheets

**User Story:** As a reader, I want option sheets to slide up over the screen and close the way I expect, so that secondary actions stay out of the way.

#### Acceptance Criteria

1. THE Cread_App SHALL implement exactly seven Bottom_Sheets, the Club_Sheet, Friend_Sheet, Own_Book_Sheet, Chat_Sheet, Meet_Sheet, Delete_Sheet and Dictionary_Sheet (the Aids_Screen's reading aids panel, though a `.sheet` in the Prototype, stays a fixed part of that screen), each drawn as the Prototype's `.well` and `.sheet` rules combine: full width at the bottom edge of the screen, above the screen content and the Tab_Bar; the `well` colour; a 6 pt `coal-rim` border on the top and sides and none at the bottom; a 32 pt radius on the top corners and square bottom corners; padding of 10 pt at the top, 22 pt at the sides and 26 pt at the bottom (22 pt for the six `.opts-sheet` sheets, every one except the Dictionary_Sheet), with the bottom padding measured from the top of the bottom safe-area inset; a centred 44 × 5 pt `coal-rim` grab handle with a 3 pt radius and 14 pt of space below it; the inner top shadow and upward drop shadow of `.sheet`; and no dimming of the screen above it.
2. WHILE the Motion_Policy is off, WHEN a Bottom_Sheet opens or closes, THE Cread_App SHALL slide the Bottom_Sheet over 320 ms with the Prototype's cubic-bezier(0.2, 0.9, 0.3, 1) easing between its open position and its closed position, which is 105 % of its own height lower, animating transform only with its opacity held at 1, and ending a closing slide with the Bottom_Sheet no longer drawn or exposed to screen readers.
3. WHEN the User presses a Bottom_Sheet's closing button ("Close" on the Club_Sheet, Friend_Sheet and Chat_Sheet, "Done" on the Own_Book_Sheet, "Cancel" on the Meet_Sheet, "Keep my account" on the Delete_Sheet, or the "Close dictionary" icon button on the Dictionary_Sheet), THE Cread_App SHALL close the Bottom_Sheet with no Repository_Layer call, leaving in place every change already made from it (for example the Own_Book_Sheet's "Open to swap" switch).
4. WHEN the User taps the screen anywhere above the top edge of an open Bottom_Sheet other than the Dictionary_Sheet, THE Cread_App SHALL close the Bottom_Sheet without activating any control under the tap (taps on the page above the Dictionary_Sheet follow 37.5, 38.2 and 38.6).
5. WHILE a Bottom_Sheet is open, THE Cread_App SHALL keep screen-reader focus inside the Bottom_Sheet, placing it on the Bottom_Sheet's first element when the Bottom_Sheet opens and exposing none of the screen or Tab_Bar behind the Bottom_Sheet to screen readers.
6. WHEN a Bottom_Sheet closes and the screen it was on stays shown, THE Cread_App SHALL move screen-reader focus to the control that opened the Bottom_Sheet (for the Dictionary_Sheet, the marked word last tapped), or to the screen's first element in screen-reader order where that control is no longer shown (after "Remove from my shelf" removes the book, 56.4) or the Bottom_Sheet opened without a press on that screen (the Meet_Sheet opened by the Swap_Done_Screen's Meet up row or after the User turns down a proposed time).
7. WHILE the Motion_Policy is on, WHEN a Bottom_Sheet opens or closes, THE Cread_App SHALL show the Bottom_Sheet at its open position, or stop drawing it and exposing its controls to screen readers, in the first frame drawn after the event, with no slide.
8. THE Cread_App SHALL give each Bottom_Sheet, in both themes, the accessibility label of its Prototype `aria-label`: "Your clubs" for the Club_Sheet, the friend's member name (for example "Irisftw") for the Friend_Sheet, "Your paper book" for the Own_Book_Sheet, "Swap options" for the Chat_Sheet, "Propose a meet-up" for the Meet_Sheet, "Delete your account" for the Delete_Sheet and "Dictionary" for the Dictionary_Sheet.
9. WHILE a Bottom_Sheet is open, THE Cread_App SHALL keep the whole Bottom_Sheet between 36 pt below the top of the screen and the top of the on-screen keyboard (or the bottom edge of the screen when no keyboard is shown), scroll any content that does not fit inside the Bottom_Sheet with no visible scroll indicator, and keep a focused text field (the Meet_Sheet's "Search for a public place") fully visible.

### Requirement 19: Screen frame

**User Story:** As a reader, I want every screen framed like the Prototype phone, with the paper behind it and content clear of the system bars, so that the layout matches on every phone.

#### Acceptance Criteria

1. THE Cread_App SHALL fill each screen edge to edge, behind the status bar and the navigation bar (2.7), with the active theme's `coal` colour and no texture on the Lapsed_Screen, Reader_Menu_Screen, Checkpoint_Screen and Chapter_Done_Screen (the Prototype's `.phone.dark` frames), and with the active theme's `paper` colour under the tiled `--tex` image of the Texture_Set on every other of the 52 screens except the Reader_Screen, whose paper follows the reading aids (37.1).
2. WHILE any of the 52 screens other than the Reader_Screen and the Aids_Screen is shown, THE Cread_App SHALL draw the Status_Fade fixed at the top of the screen, above the screen's content and below any open Bottom_Sheet, as tall as the larger of 48 pt and the top Safe_Area_Inset, in the screen's background colour of criterion 1 with no texture: in the Day_Theme fully opaque over its top 55 % and fading linearly to fully transparent at its bottom edge, and in the Spooky_Theme at 82 % opacity over its top 18 % and fading linearly to fully transparent at its bottom edge, as the `.status` gradients in `app.css` and `spooky.css`.
3. WHILE the content of any of the 52 screens other than the Reader_Screen (which turns pages, 37.2) and the Aids_Screen (a fixed page preview over the aids panel, 42.1) is taller than the screen, THE Cread_App SHALL let the User scroll that content vertically in a scroll area that spans the full height of the screen, so that scrolled content passes under the Status_Fade and behind the Tab_Bar, with no scroll indicator shown at any time.
4. WHILE the Tab_Bar or the Swap_Chat_Screen's message composer is shown, THE Cread_App SHALL end the screen's scroll range with the bottom edge of the last content 32 pt above the top edge of the Tab_Bar, or 24 pt above the top edge of the composer (the Prototype's 112 pt and 104 pt bottom padding less the bar's 14 pt offset and 66 pt height), exactly when the content scrolls and at least that distance when it does not.
5. WHILE the device width is 393 pt, the operating system's text size is at its default (100 %) and "Larger buttons" is off (73.1), THE Cread_App SHALL draw every element of each screen with the Prototype's width, height, padding, margin, gap, border width, corner radius, font size and line height at 1 CSS px to 1 pt (3.5), each within 0.5 pt, except the offsets set by criteria 7 to 9 and space that stretches to fill the screen height.
6. WHILE the device width is from 360 pt to 430 pt inclusive, THE Cread_App SHALL draw Spines, Candles, Wax_Seals, avatars and covers at their sizes at 393 pt, and SHALL draw each block that spans the content width at 393 pt (353 pt, or 345 pt on Onboarding_Layout_Screens) at the device width less 40 pt (less 48 pt on Onboarding_Layout_Screens), with all text wrapping inside its block and none clipped, except text that the Prototype truncates with an ellipsis.
7. WHILE any of the 52 screens other than the Reader_Screen and the Aids_Screen is scrolled to the top, THE Cread_App SHALL place the top edge of the screen's content area at a distance from the top edge of the screen equal to the larger of the top Safe_Area_Inset and the Prototype's top padding for that screen: 54 pt on Onboarding_Layout_Screens, the Reader_Menu_Screen and the Checkpoint_Screen, and 58 pt on every other screen.
8. WHILE any of the 52 screens other than the Reader_Screen, the Aids_Screen, the Swap_Chat_Screen and the screens that show the Tab_Bar is shown, THE Cread_App SHALL end the screen's scroll range with the bottom edge of the last content at a distance from the bottom edge of the screen equal to the larger of the bottom Safe_Area_Inset and the Prototype's bottom padding for that screen (26 pt on Onboarding_Layout_Screens, 24 pt on the Checkpoint_Screen, 22 pt on the Reader_Menu_Screen and 112 pt on every other screen), exactly when the content scrolls and at least that distance when it does not.
9. WHILE the Tab_Bar or the Swap_Chat_Screen's message composer is shown, THE Cread_App SHALL draw it 12 pt in from the left and right edges of the screen and 66 pt tall, with its bottom edge at a distance from the bottom edge of the screen equal to the larger of 14 pt and the bottom Safe_Area_Inset.

### Requirement 20: Welcome (screen 01)

**User Story:** As a new reader, I want a welcome that names the habit and its size, so that I know what Cread asks of me before I sign up.

#### Acceptance Criteria

1. THE Welcome_Screen SHALL draw the Welcome_Alcove at the top of its content as follows. The arch is 318 pt high, with a 7 pt `coal-rim` border on its top and sides, 150 pt top corner radii, the active theme's `pit` colour with no plaster texture or plank (8.9 and 68.4 apply to Niches only), and the ember glow of `.alcove::before` in `app.css` behind its contents (`.spooky .alcove::before` in the Spooky_Theme). While its Candle gutters (68.6), the whole arch dims to 0.8 brightness. On the arch's floor stand, from left to right, centred and 5 pt apart (17 pt on either side of the Candle): the Spines titled "Sleepy Hollow" (30 × 134 pt), "Time Machine" (26 × 124 pt) and "Dracula" (34 × 142 pt); a lit Candle with no dish and its wax fixed at 72 % of the 150 pt column (108 pt) whatever the streak and the Mock_Clock (12.2 and 12.3 do not apply); "Jane Eyre" (30 × 128 pt); and "Jekyll & Hyde" (28 × 138 pt), standing 21 pt right of "Jane Eyre" and rotated −8° about its bottom right corner as `.spine.lean`. Each Spine has the colours, Binding and Ornament that `BOOKS` lists for its book, at the size given here in place of the `BOOKS` size of 14.1, and does not lift, navigate or act when pressed. Every Spine and the Candle are drawn whole inside the arch at device widths from 360 pt to 430 pt.
2. WHEN the User presses "Create your reader card", THE Navigator SHALL open the Sign_Up_Screen.
3. WHEN the User presses "Log in to my account", THE Navigator SHALL open the Log_In_Screen.
4. THE Welcome_Screen SHALL show the following under the Welcome_Alcove, from top to bottom. First comes a Ledge with no Brass_Plate. Next is the wordmark, with its visible letters centred within 1 pt of the screen's horizontal centre (no trailing letter spacing after the last letter). Then comes the centred line. Last is a foot block, placed 26 pt above the bottom edge of the safe area, or 22 pt below the line where the content is taller than the screen. The foot block holds the coal button "Create your reader card", the text link "Log in to my account" and the centred fine print. Each text comes from the Copy_Table with these day / spooky wordings: wordmark "CREAD" / "Cread"; line "Read the classics with friends, ten minutes a day." / "Read the dark classics with friends, ten minutes a night."; fine print "Free to read. Every book is in the public domain." / "Free to read. Every author here is long dead.". The button and the link keep the same wording in both themes.
5. THE Welcome_Screen SHALL expose exactly these elements to screen readers, in this order: the wordmark as a heading, the line, "Create your reader card", "Log in to my account" and the fine print. The Welcome_Alcove (including its Spines and Candle) and the Ledge are hidden from screen readers.

### Requirement 21: Sign up and log in (screens 02 and 03)

**User Story:** As a new or returning reader, I want short sign-up and log-in forms, so that I get to my books fast.

#### Acceptance Criteria

1. THE Sign_Up_Screen SHALL show, from top to bottom: a Back control; the heading "Create your account"; the lead "Your shelf, streak and notes are saved to it."; an Email field labelled "Email" that accepts at most 254 characters; a Password field labelled "Password" that accepts at most 128 characters, with the show and hide password button (9.5, 9.10); the length hint under the Password field (21.2, 21.3); the coal button "Create account"; an Or_Divider; the ghost buttons "Continue with Google" and "Continue with Apple", on both iOS and Android; and a foot block at the bottom of the content, at least 22 pt below "Continue with Apple", holding the centred fine print "By continuing you accept the terms and the privacy notice." and the text link "Log in instead". Each time the Sign_Up_Screen is added to the Navigation_History, both fields are empty and show the Prototype's sample values "corvid@mail.example" and "ravenquill9" as placeholders. Every text comes from the Copy_Table, with the same wording in both themes.
2. WHILE the Sign_Up_Screen password has 8 or more characters, THE Sign_Up_Screen SHALL show under the Password field the hint "{n} characters. The minimum is 8.", where {n} is the number of characters in the field, spaces included, updated on every change to the field, in the `ok` style of `.field small.ok` with the check icon.
3. IF the Sign_Up_Screen password has fewer than 8 characters, THEN THE Sign_Up_Screen SHALL show under the Password field the hint "{n} characters. The minimum is 8." ("1 character. The minimum is 8." when {n} is 1, and "0 characters. The minimum is 8." when the field is empty) in the `bad` style of `.field small.bad` with the x icon in place of the check icon, and draw "Create account" unavailable (9.3, 9.9).
4. WHEN the User presses "Create account" while it is available (21.3, 21.12), THE Cread_App SHALL create an account through the Repository_Layer with the entered email (leading and trailing spaces removed) and password, store the session in the Local_Store as signed in with onboarding unfinished, and open the Card_Screen once the call has succeeded (17.4).
5. WHEN the User presses "Continue with Google" or "Continue with Apple", THE Cread_App SHALL sign in through the Mock_Backend's simulated provider (76.9) whatever the Email and Password fields hold, store the session in the Local_Store as signed in with onboarding unfinished, and open the Card_Screen once the sign-in has succeeded (17.4).
6. THE Log_In_Screen SHALL show, from top to bottom: a Back control; the heading "Welcome back"; the lead "Log in to open your book where you left it."; an Email field labelled "Email" that accepts at most 254 characters; a Password field labelled "Password" that accepts at most 128 characters, with the show and hide password button (9.5, 9.10); the left-aligned text link "Reset my password"; the coal button "Log in"; an Or_Divider; the ghost button "Email me a sign-in link"; and a foot block at the bottom of the content holding the text link "Create a reader card". Each time the Log_In_Screen is added to the Navigation_History, both fields are empty and show "corvid@mail.example" and "ravenquill9" as placeholders. Every text comes from the Copy_Table, with the same wording in both themes.
7. WHEN the User presses "Log in" and the Mock_Backend accepts the entered email and password (76.7; the email compared ignoring letter case and leading and trailing spaces, the password compared exactly), THE Cread_App SHALL store the session in the Local_Store as signed in with onboarding finished and open the Today_Screen with the Navigation_History cleared (16.12), once the call has succeeded (17.4).
8. IF the Mock_Backend rejects the entered email and password as matching no account (76.7), including when either field is empty, THEN THE Log_In_Screen SHALL stay open with both entered values unchanged and show "Email or password is wrong." under the Password field, in place of the error line of 10.11 (17.8), in the `bad` style with the x icon and announced to screen readers, until the User next changes either field or presses "Log in" again.
9. WHEN the User presses "Reset my password" while it is available (21.12), THE Log_In_Screen SHALL request a password reset link for the address in the Email field through the Repository_Layer (76.9) and act as a Done_Control with the text "Reset link sent. Check your email" (10.1, 10.7).
10. WHEN the User presses "Email me a sign-in link" while it is available (21.12), THE Log_In_Screen SHALL request a sign-in link for the address in the Email field through the Repository_Layer (76.9) and act as a Done_Control with the text "Link sent. Check your email" (10.1, 10.7).
11. WHEN the User presses "Log in instead" on the Sign_Up_Screen or "Create a reader card" on the Log_In_Screen, THE Navigator SHALL open the Log_In_Screen or the Sign_Up_Screen respectively, returning to the earlier entry where that screen is already in the Navigation_History (16.14).
12. WHILE the Email field of the Sign_Up_Screen or the Log_In_Screen does not hold a Valid_Email_Address, THE Cread_App SHALL draw unavailable (9.3) and ignore presses on (9.9) the controls that send to that address: "Create account" on the Sign_Up_Screen, and "Reset my password" and "Email me a sign-in link" on the Log_In_Screen, except that a control already in the Done_State stays in the Done_State.
13. IF the Email field of the Sign_Up_Screen or the Log_In_Screen is not empty and does not hold a Valid_Email_Address, THEN THE Cread_App SHALL show under that Email field one hint line from the Copy_Table stating that the text is not an email address, in the `bad` style with the x icon and announced to screen readers when it appears, until the field is emptied or holds a Valid_Email_Address.
14. IF the Mock_Backend refuses "Create account" because an account with the entered email already exists (the seeded `corvid@mail.example` or an account created on the device, compared as in 21.7), THEN THE Sign_Up_Screen SHALL create no account, stay open with both entered values unchanged, and show under the Email field, in place of the error line of 10.11 (17.8), a line from the Copy_Table stating that this email already has an account, in the `bad` style with the x icon, until the User next changes the Email field.

### Requirement 22: Reader card (screen 04)

**User Story:** As a new reader, I want to make a library card with my name and face, so that other readers recognise me.

#### Acceptance Criteria

1. THE Card_Screen SHALL show the following, from top to bottom, with the same wording in the Day_Theme and the Spooky_Theme: the Back control (16.8, 16.9, 25.5); the step bar filled to 17 % with the step count "1/6", the bar labelled "Step 1 of 6" for screen readers; the heading "Make your reader card"; the reader Library_Card preview, 18 pt below the heading, holding the head "CREAD LENDING LIBRARY", the User's face at 64 × 64 pt (22.10), the card name (22.2) in 17 pt bold that wraps at any character, "Reader no. {number}", "Member since {month year}" and a red Stamp "Admitted {date}" placed 14 pt from the card's right edge and 12 pt from its bottom edge, where {number} is the account's reader number as six digits with leading zeros, {month year} is the full month name and year of the account's admission date, and {date} is that date as the day of the month without a leading zero, the three-letter month and the year, all three from the Repository_Layer (Seed_Data: 004217, "March 2027", "30 Mar 2027"); the "Reader name" field, which opens holding the reader name the Repository_Layer holds for the account (Seed_Data: "corvid_reads"), accepts at most 18 characters (typed or pasted text past the 18th character is dropped) and offers no autofill; the name hint (22.3, 22.4, 22.5, 22.14); the label "Face"; the Face picker (22.6); the face hint (22.9); and the coal button "Stamp my card", which is enabled only in the state of 22.5.
2. WHEN the text in the Reader name field changes, THE Card_Screen SHALL show the Trimmed_Name as the card name on the card preview within 100 ms of the change, or "your_name" when the Trimmed_Name is empty.
3. IF the Trimmed_Name has fewer than 3 characters, THEN THE Card_Screen SHALL show "At least 3 letters." in the `bad` style with an x icon, make no Name_Check, and disable "Stamp my card", meaning that the button ignores presses, reports itself as disabled to screen readers and is drawn with the `.btn[aria-disabled]` look of `app.css` (saturation 0.5, brightness 0.85).
4. IF the Trimmed_Name has 3 or more characters and the Repository_Layer reports it as another member's reader name, either in the Name_Check answer for that exact Trimmed_Name or by rejecting "Stamp my card" with the `conflict` error, THEN THE Card_Screen SHALL show "Another reader has this name." in the `bad` style with an x icon and disable "Stamp my card" as in 22.3. The Mock_Backend reports a name as taken exactly when the Trimmed_Name, ignoring letter case, is irisftw, pixelpioneer, marlow_reads, clerval, thornfield, quillon, ishmael_at_sea, bartleby or havisham.
5. WHILE the Trimmed_Name has 3 or more characters and the Repository_Layer's Name_Check answer for that exact Trimmed_Name is that no other member has it, THE Card_Screen SHALL show "This name is free." in the `ok` style with a check icon and enable "Stamp my card".
6. THE Card_Screen SHALL show the Face picker as one row of seven circles, grouped for screen readers under the label "Face". Each circle is 44 pt across with 6 pt gaps, and all seven narrow equally when the row does not fit the screen width. The first circle is the upload button, labelled "Upload a photo for your card": it shows a 21 pt camera icon on the `.faces .up` well of `app.css`, or, while a Kept_Photo exists, the Kept_Photo filling the circle with no icon and with the photo look of 22.10. Six face-colour buttons follow, each drawn as its colour's face (22.10) and labelled for screen readers with its name, in this order: Coal `#33302b`, Oxblood `#7c2416`, Moss `#34502c`, Ink blue `#2c4a73`, Brass `#8c6a26` and Russet `#7a4b2a`. The chosen face (the pressed face-colour button, or the upload button while the Photo_Face is chosen) is ringed by a 2 pt gap in the `paper` colour and a 2.5 pt ring in the `ink` colour. Each face-colour button reports its pressed state to screen readers. Coal is chosen while the account has no saved face.
7. WHEN the User picks an image in the Device_Services photo picker that the upload button opens (while no Kept_Photo exists or while the Photo_Face is chosen), THE Cread_App SHALL crop the image to a square whose side s is the smaller of its width w and height h, with the crop's left edge (w − s) / 2 from the image's left edge and its top edge 0.3 × (h − s) from the image's top edge for an image taller than wide, or 0.5 × (h − s) otherwise, scale the crop to 192 × 192 px, save it on the device as a JPEG at quality 0.86 as the new Kept_Photo (replacing any earlier Kept_Photo), and choose the Photo_Face.
8. WHEN the User presses a face-colour button, THE Card_Screen SHALL choose that face colour, mark it as the only pressed face-colour button and draw the card preview face and every other picture of the User in that colour (22.10), while keeping any Kept_Photo on the device.
9. THE Card_Screen SHALL show, as the face hint under the Face picker, the wording for the current face choice: "Pick a colour, or tap the camera to use a photo of your own." while no Kept_Photo exists; "Your photo is kept. Tap it to put it back on the card." while a Kept_Photo exists and a face colour is chosen; and "Your photo is on the card. Tap it again to change it, or take it off." while the Photo_Face is chosen, with "take it off" drawn as a bold, underlined link in the `ink` colour (`.hint button` in `app.css`) that screen readers report as a button.
10. THE Cread_App SHALL draw every picture of the User on every screen (avatars, Track pins, reader Library_Cards) as the chosen face. A face colour is drawn as a circle in that colour with the two cream eyes of `.face` in `app.css`: each eye is 13 % of the circle's width across, the tops of both eyes sit at 40 % of the circle's height, the left eye's left edge is 30 % of the width from the circle's left edge, and the right eye's right edge is 30 % of the width from the circle's right edge. The Photo_Face is drawn as the Kept_Photo scaled to cover the circle, with no eyes. By day the photo is unfiltered. In the Spooky_Theme the photo is drawn through sepia 0.8, then contrast 1.12, then brightness 0.88, with an inner shadow of 9 pt blur and 3 pt spread in `rgba(18,8,2,.8)` (`.spooky.me-photo span.av.face` in `app.css`).
11. WHEN the User presses "Stamp my card" while it is enabled, THE Cread_App SHALL save the Trimmed_Name and the chosen face (the face colour, or the Photo_Face with its Kept_Photo file) in the Local_Store, send both to the Repository_Layer, and open the Goal_Screen (the Settings_Screen in edit mode, 26.3) only after both have succeeded, as 17.4 states, with failures handled as in 17.8 and 22.4.
12. WHILE a Kept_Photo exists and a face colour is chosen, WHEN the User presses the upload button, THE Card_Screen SHALL choose the Photo_Face without opening the photo picker.
13. WHEN the User presses the "take it off" link, THE Cread_App SHALL delete the Kept_Photo from the device and choose Coal as a press on the Coal button does (22.8).
14. IF the Repository_Layer rejects the Name_Check for the current Trimmed_Name, THEN THE Card_Screen SHALL show, in place of the name hint, the line "This did not load." with the "Try again" text link of 74.9, which repeats the Name_Check, and keep "Stamp my card" disabled as in 22.3.

### Requirement 23: Daily goal and reading comfort (screens 05 and 06)

**User Story:** As a new reader, I want to pick a small daily goal and the page that reads best for me, so that reading fits my day and my eyes.

#### Acceptance Criteria

1. THE Goal_Screen SHALL show, from top to bottom: a top row with the Back control at the left, a step bar filled to 33 % of its width and the step count "2/6"; the heading "How much will you read a day?"; the lead "Pick small. You can raise it later."; an option list of four options, each showing its page count as the option title, a minutes line under the title and a tag at its right end, namely "5 pages" / "About 8 minutes" / "Light", "10 pages" / "About 15 minutes" / "Steady", "20 pages" / "About 30 minutes" / "Serious" and "40 pages" / "About an hour" / "Devoted"; the hint line of 23.3; and a foot block with the coal button "Set my goal"; with every text in the same wording in the Day_Theme and the Spooky_Theme.
2. WHEN the Goal_Screen opens, THE Goal_Screen SHALL select the option whose page count equals the daily goal saved in the Local_Store, or the "10 pages" option where the Local_Store holds no daily goal.
3. THE Goal_Screen SHALL show, in the hint line under the options, the text "A 300-page classic takes {d} days at this pace." for the option currently selected, including when the screen opens, where d is 300 divided by the selected page count rounded up to a whole number: 60 for 5 pages, 30 for 10 pages, 15 for 20 pages and 8 for 40 pages.
4. WHEN the User presses "Set my goal", THE Local_Store SHALL save the page count of the selected option (5, 10, 20 or 40) as the daily goal, replacing any daily goal saved before.
5. THE Comfort_Screen SHALL show, from top to bottom: a top row with the Back control at the left, a step bar filled to 50 % of its width and the step count "3/6"; the heading "Pick the page that reads best"; the lead "You can change every part of it from Aa while you read."; an option list of three options, each showing its name as the option title over a preview set at 15 pt and weight 400, namely Classic with "Call me Ishmael. Some years ago, never mind how long precisely, I thought I would sail about a little." in Literata at line height 1.55, Open with "Call me Ishmael. Some years ago, never mind how long precisely." in Atkinson Hyperlegible with the `.pvt.open` spacing of `app.css` (letter spacing 0.03 em, word spacing 0.12 em, line height 1.9), and Guided with "Call me Ishmael. Some years ago, never mind how long precisely." in Lexend with the same `.pvt.open` spacing and the words "Some years ago, never mind" drawn on the `.pvt mark` highlight of `app.css`; the hint "Open widens the spacing. Guided adds line focus and read-aloud."; and a foot block with the coal button "Use this page"; with every text in the same wording in the Day_Theme and the Spooky_Theme.
6. WHEN the User presses "Use this page" while Classic is selected, THE Local_Store SHALL set the reading aids of 42.1 to typeface Literata, spacing Normal, Line focus off and Read aloud off, leaving the text size and the paper unchanged.
7. WHEN the User presses "Use this page" while Open is selected, THE Local_Store SHALL set the reading aids of 42.1 to typeface Atkinson Hyperlegible (the Aids_Screen's "Atkinson"), spacing Wide, Line focus off and Read aloud off, leaving the text size and the paper unchanged.
8. WHEN the User presses "Use this page" while Guided is selected, THE Local_Store SHALL set the reading aids of 42.1 to typeface Lexend, spacing Wide, Line focus on and Read aloud on, leaving the text size and the paper unchanged.
9. WHEN the User presses "Use this page", THE Navigator SHALL open the Room_Screen.
10. WHEN the Comfort_Screen opens, THE Comfort_Screen SHALL select the option saved as the reading comfort in the Local_Store, or Classic where the Local_Store holds no reading comfort.
11. WHEN the User presses "Set my goal", THE Navigator SHALL open the Comfort_Screen.
12. WHEN the User presses "Use this page", THE Local_Store SHALL save the name of the selected option (Classic, Open or Guided) as the reading comfort.

### Requirement 24: Reading room and reminder (screens 07 and 08)

**User Story:** As a new reader, I want to choose a day or after-dark room and when I usually read, so that the app looks and nudges the way I like.

#### Acceptance Criteria

1. THE Room_Screen SHALL show, from top to bottom: the top row with the Back control, the step bar filled to 67 % and the step count "4/6"; the heading "Choose your reading room"; the lead line with the day / spooky wordings "The same library by day or after dark. You can change it in Settings." / "The lights are out. Settings brings them back."; the two Room_Cards side by side; and the coal button "Keep this room" at the foot. The left Room_Card is titled "By day" with the description "Parchment, candlelight and every kind of classic", and its arch holds, from left to right, the Spines of Pride and Prejudice (`pride`, 17 × 70 pt), The Tale of Peter Rabbit (`peterrabbit`, 14 × 58 pt), The Happy Prince (`happyprince`, 18 × 78 pt) and Jane Eyre (`janeeyre`, 16 × 64 pt, leaning as in 14.6). The right Room_Card is titled "After dark" with the description "Cobwebs, spiders, blood and horror picks", and its arch holds a moonlet, the three bats and the spider hanging on its thread from the arch top (`svg.bats`, 7.3), and, from left to right, the Spines of Dracula (`dracula`, 18 × 76 pt), Frankenstein (`frankenstein`, 15 × 62 pt), The Fall of the House of Usher (`usher`, 16 × 70 pt) and The Masque of the Red Death (`reddeath`, 14 × 56 pt, leaning). Every arch Spine shows its colours and no title, as in 14.7. The heading, the Room_Card titles and descriptions and the button keep the same wording in both themes. For screen readers, the Room_Cards sit in a group labelled "Reading room", and each Room_Card is one button labelled with its title followed by its description, with its arch and Ledge hidden.
2. WHEN the User presses a Room_Card, THE Room_Screen SHALL stay open with no other screen opened, while the theme change, the Room_Card states and the press on the active theme's Room_Card follow Requirement 4 (4.2, 4.4 to 4.7 and 4.11).
3. WHEN the User presses "Keep this room", THE Navigator SHALL open the Reminder_Screen, and the press SHALL change neither the active theme nor the theme saved in the Local_Store (a theme transition already started still applies its theme as Requirement 4 sets out).
4. THE Reminder_Screen SHALL show, from top to bottom: the top row with the Back control, the step bar filled to 83 % and the step count "5/6"; the heading "When do you read?"; the lead "One reminder a day, at the time you choose."; an option list of three options, each with its name, a hint line under the name and its time at the right: Morning, "With the first coffee", 07:30; Midday, "On a break", 12:30; and Evening, "Before bed", 21:00, which is the selected option whenever the Local_Store holds no reminder answer; the Notification_Preview, holding the fire-simple icon in `ember` on a round `coal-deep` recess beside the title "Cread · {time}", with the body under the title in the day / spooky wordings "Your book is open where you left it. Ten minutes keep your candle lit." / "Something waits where you left off. Ten minutes keep your candle lit."; and at the foot the coal button "Turn on the reminder" above the text link "Skip the reminder". Times are written in 24-hour "HH:MM" form whatever the device's clock setting, and every text other than the Notification_Preview body keeps the same wording in both themes.
5. WHEN the User selects a time option, THE Reminder_Screen SHALL show "Cread · {time}" as the Notification_Preview title, where {time} is the time printed on the selected option (07:30, 12:30 or 21:00), and leave the Notification_Preview body unchanged (9.6, announced as in 72.5).
6. WHEN the User presses "Turn on the reminder", THE Local_Store SHALL save the reminder as on at the time of the selected option and THE Navigator SHALL open the First_Book_Screen, except where 24.10 applies.
7. WHEN the User presses "Skip the reminder", THE Local_Store SHALL save the reminder as off and THE Navigator SHALL open the First_Book_Screen, without asking for notification permission.
8. WHERE local notifications are enabled in the build, WHEN the Local_Store saves the reminder as on at a time (24.6 or 26.4), THE Cread_App SHALL cancel any Reminder_Notification scheduled before and schedule one Reminder_Notification that repeats every day at that time in the device's local time, titled "Cread · {time}" with the Notification_Preview body in the wording of the theme active at the save, so that no more than one Reminder_Notification is scheduled at any moment.
9. WHERE local notifications are enabled in the build, WHEN the Local_Store saves the reminder as off (24.7, or "Turn the reminder off" in edit mode under 26.4), THE Cread_App SHALL cancel the scheduled Reminder_Notification, leaving no Reminder_Notification scheduled.
10. WHERE local notifications are enabled in the build, IF notification permission is denied when the User presses "Turn on the reminder" or, in edit mode, "Save the reminder" (whether the User denies the request of 80.2 or denied it earlier), THEN THE Reminder_Screen SHALL stay open in place of 24.6 and 26.3, leave the saved reminder answer unchanged, schedule no Reminder_Notification, and show one line from the Copy_Table under the pressed button stating that notifications for Cread are off in the device settings, until the User next presses that button or the text link below it, or leaves the screen.
11. THE Room_Screen SHALL draw each Room_Card as `.room` in `app.css` does. The two Room_Cards stand in equal columns 14 pt apart, starting 20 pt below the lead. Each arch is the card's full width and 200 pt high, with a 6 pt border on its top and sides in the border colour of `.room .arch`, 84 pt top corner radii and its contents clipped to it. The arches take the backgrounds of `.room.r-day .arch` and `.room.r-night .arch`, identical in the Day_Theme and the Spooky_Theme. The night moonlet is 44 pt across, with its left edge at 52 % of the arch's inner width and its top 34 pt below the arch's inner top. The Spines stand centred on the arch floor, 2 pt apart, in front of the moonlet, bats and spider. Under the arch is a Ledge extending 4 pt beyond the card on each side. Below the Ledge, centred, come the title, 14 pt below the Ledge in 16 pt display bold after a 16 pt round marker 8 pt to its left, and then the description, 5 pt below the title at 12.5 pt in `ink-2`. The Room_Card marked pressed (4.2) has its arch border in `ember` and its marker filled with `ember` inside a 4 pt `paper` ring and a 2 pt `ember` outer ring. The Room_Card not marked pressed is drawn at 66 % opacity, with its marker as an empty 2 pt ring of `ink` at 50 % opacity. A Room_Card is scaled to 0.98 for as long as the finger is down on it.

### Requirement 25: First book and onboarding completion (screen 09)

**User Story:** As a new reader, I want to start with a story I can finish tonight, so that my first session ends with a finished book.

#### Acceptance Criteria

1. THE First_Book_Screen SHALL show, from top to bottom: a top row with the Back control, the step bar filled to 100 % (labelled "Step 6 of 6" for screen readers, 72.3) and the step count "6/6"; the heading "Start with one you can finish tonight" (spooky "Start with one to finish before midnight"); the lead "Three short stories. Each has one checkpoint." (spooky "Three short horrors. Each has one checkpoint."); three option rows, each holding the book's cover (46 pt wide at the cover image's own aspect ratio, which gives 70, 74 and 65 pt high by day and 69, 69 and 67 pt at night, with the `.cover` corner radius and shadow of `app.css`, hidden from screen readers), the title above the author, and the reading time "{m} min" at the row's right end, taken from the book's catalogue reading time in Seed_Data; and a foot block with the coal button "Start reading" above the text link "Browse the whole library", both worded the same in both themes. In the Day_Theme the options are, in this order, The Happy Prince (Oscar Wilde, 20 min), Rip Van Winkle (Washington Irving, 35 min) and The Tale of Peter Rabbit (Beatrix Potter, 5 min). In the Spooky_Theme they are the night Content_Variant of 5.6: The Cask of Amontillado (Edgar Allan Poe, 10 min), The Masque of the Red Death (Edgar Allan Poe, 12 min) and The Yellow Wallpaper (Charlotte Perkins Gilman, 25 min).
2. WHEN the First_Book_Screen opens, THE First_Book_Screen SHALL show the first option of the shown Content_Variant (The Happy Prince in the Day_Theme, The Cask of Amontillado in the Spooky_Theme) as selected (25.6) and the other two options as not selected.
3. WHEN the User presses "Start reading", THE Cread_App SHALL save the selected book as the first book answer (78.1) and mark onboarding finished in the Local_Store only after the Repository_Layer has added the book to the User's Reading shelf (25.7). THE Cread_App SHALL then open the Reader_Screen on the Screen_Page that holds the first character of that book's Bundled_Book text, whatever reading position 37.10 has saved for the book. For The Happy Prince this Bundled_Book is The Happy Prince and Other Tales (35.1), which opens with that tale.
4. WHEN the User presses "Browse the whole library", THE Cread_App SHALL mark onboarding finished in the Local_Store, leave the first book answer empty, add no book to any of the User's shelves, and open the Library_Screen.
5. WHEN the User presses the Back control on the Card_Screen, Goal_Screen, Comfort_Screen, Room_Screen, Reminder_Screen or First_Book_Screen outside edit mode (Requirement 26), THE Navigator SHALL open the Back target that the Flow_Map lists for that screen: the Sign_Up_Screen, Card_Screen, Goal_Screen, Comfort_Screen, Room_Screen or Reminder_Screen respectively. The opened screen SHALL show the selection and entered text it had when the User left it, and every answer already saved in the Local_Store SHALL stay unchanged.
6. WHEN the User presses an option row, including the option that is already selected, THE First_Book_Screen SHALL show that option as selected in the `.opt[aria-pressed=true]` style of `app.css` and expose it to screen readers as selected (72.2), show the other two options as not selected in the `.opt` style, keep the screen open, and write nothing to the Local_Store or the Repository_Layer.
7. WHEN the User presses "Start reading", THE Repository_Layer SHALL add the selected book to the User's Reading shelf. The Library_Screen's Reading Niche SHALL then show the book as a Faceout with its bookmark tab (13.5) and count it on its plate ("Reading · 4" with Seed_Data). A book already on the User's Finished shelf (The Yellow Wallpaper in Seed_Data) SHALL also stay on the Finished shelf, with the Finished count unchanged.
8. IF the Repository_Layer rejects adding the selected book to the Reading shelf, THEN THE Cread_App SHALL leave onboarding unfinished and the first book answer empty in the Local_Store, keep the First_Book_Screen open with the same option selected, and show the failure as 17.8 states, so that a relaunch opens the Welcome_Screen (16.11).

### Requirement 26: Editing onboarding answers from Settings

**User Story:** As a reader, I want to change my card, goal and reminder on the same screens I used at sign-up, so that there is one place for each choice.

#### Acceptance Criteria

1. WHEN the Navigator opens the Card_Screen, Goal_Screen or Reminder_Screen from its Settings_Screen row (63.5), THE Cread_App SHALL show the screen in Edit_Mode with the answer saved in the Local_Store selected: on the Card_Screen, the saved reader name in the Reader name field and on the card preview, and the saved face colour selected or the saved photo on the card with the hint of 22.9; on the Goal_Screen, the option of the saved goal (5, 10, 20 or 40 pages) with its hint (23.3); on the Reminder_Screen, the option of the saved reminder time with the preview "Cread · {time}", or the Evening option (21:00) when the saved reminder is off.
2. WHILE in Edit_Mode, THE Cread_App SHALL show, in both themes, the edit wording of `EDIT` and `setEdit()` in `app.js` in place of the sign-up wording, with every other text of the screen as in the onboarding flow: on the Card_Screen, the heading "Your reader card" for "Make your reader card" and the button "Save my card" for "Stamp my card"; on the Goal_Screen, the button "Save the goal" for "Set my goal"; on the Reminder_Screen, the button "Save the reminder" for "Turn on the reminder" and the text link "Turn the reminder off" for "Skip the reminder".
3. WHILE in Edit_Mode, WHEN the User presses the Back control, uses the iOS edge-swipe back gesture, presses the Android back button, presses "Save my card", "Save the goal" or "Save the reminder", or presses "Turn the reminder off", THE Navigator SHALL return to the Settings_Screen that opened the screen and remove the edited screen from the Navigation_History, in place of the onboarding targets of 22.11, 23.4, 24.6, 24.7 and 25.5, and, after a save button or "Turn the reminder off", only once the save has succeeded (17.4).
4. WHILE in Edit_Mode, WHEN the User presses "Save my card", "Save the goal", "Save the reminder" or "Turn the reminder off", THE Cread_App SHALL replace the saved answer in the Local_Store with the answer on the screen: for "Save my card", the reader name and face, also sent to the Repository_Layer as 22.11 does; for "Save the goal", the selected daily goal; for "Save the reminder", the reminder as on at the selected time; for "Turn the reminder off", the reminder as off.
5. WHILE in Edit_Mode, THE Cread_App SHALL hide the screen's step bar and step count from sight and from screen readers while keeping the space of both, so that the Back control, the heading and every element below them sit at the same positions as in the onboarding flow, as `.editing .ob-top .bar,.editing .stepn{visibility:hidden}` in `app.css` does.
6. WHEN the Settings_Screen is shown again after a save in Edit_Mode (26.4), THE Settings_Screen SHALL show the saved answer in the row that opened the edited screen: "{n} pages" (5, 10, 20 or 40) in the Daily goal row, the saved time as "{time}" (07:30, 12:30 or 21:00) or "Off" in the Reminder row, and the unchanged text "Name and photo" in the Reader card row.
7. IF the User leaves a screen in Edit_Mode by the Back control, the iOS edge-swipe back gesture or the Android back button, THEN THE Cread_App SHALL discard every change made on that screen, keeping the answer saved in the Local_Store and the Repository_Layer, the value in the Settings_Screen row and the User's face on every other screen as they were before the screen was opened.
8. WHILE the Card_Screen is in Edit_Mode, THE Card_Screen SHALL enable and disable "Save my card" by the name checks of 22.3 to 22.5, counting the User's saved reader name, compared case-insensitively, as free rather than taken.

### Requirement 27: Today (screen 10)

**User Story:** As a reader, I want one next action on top and my friends' activity below, so that opening the app tells me what to read now.

#### Acceptance Criteria

1. THE Today_Screen SHALL show a top bar with these parts. On the left is one link to the Profile_Screen. The link holds the User's avatar (face colour or photo, 75.1), the bold league name "{league} League" and the line "{rank} of {N} this week". The rank is the User's weekly rank in that league, written as an English ordinal (1st, 2nd, 3rd, 4th, 11th, 12th, 13th, 21st and so on). N is the number of readers in the league (49.5). Seed_Data gives "Cloth League" and "7th of 30 this week". On the right is the Inbox icon button with the bell icon, then the streak chip with the fire-simple icon and s. The Inbox button carries the `.dot` unread mark of `app.css` only while n is 1 or more, where n is the number of inbox items not yet marked read (30.6; 3 in Seed_Data). s is the current streak of 28.2 (14 in Seed_Data).
2. THE Today_Screen SHALL give screen readers these labels: the profile link "{league} League, {rank} of {N} this week"; the Inbox button "Inbox, {n} new" while n is 1 or more, and "Inbox" while n is 0; the streak chip "{s} day streak"; the current book's cover "Cover of {title}"; the current book's progress bar "{pct} percent read"; the Goal_Ring "{read} of {goal} pages read today"; the Track "Race positions: " followed by "{name} page {page}" for each race reader in descending order of Race_Position, separated by ", ", with the User named "you"; each Faceout "{title}, {pct} percent read"; the add slot "Add a book"; each kudos button "Give kudos". Here pct = round(100 × p / P), as in 13.5.
3. THE Today_Screen SHALL show the current book well with, in order: the current book's cover; the eyebrow "Your current book" (spooky "Tonight's reading"); the title and the author; a progress bar filled to p / P; the line "Page {p} of {P} · {m} min to checkpoint"; the Goal_Ring, filled to min(read, goal) / goal, with "{read}/{goal}" at its centre; the bold line "{k} pages left today", with "They keep your {s}-day streak going." under it; and the `.btn-cream` button with the book-open icon, labelled "Read the next {k} pages". p is the User's Furthest_Page in the current book and P is the book's number of Canonical_Pages (112 and 430 in Seed_Data). c is the lowest Checkpoint page above p that the User has not passed, and m = max(1, ⌊(c − p) × Reading_Pace⌋), which gives ⌊8 × 1.2⌋ = 9 in Seed_Data; the part " · {m} min to checkpoint" is left out when the book has no such Checkpoint. read is the number of Canonical_Pages added to today's pages read (37.9) on the Mock_Clock's date, across all books (8 in Seed_Data). goal is the daily goal in the Local_Store. k = goal − read; when k is 1 the texts read "1 page left today" and "Read the next page". While s is 0, the streak line reads "They light a new candle." instead.
4. THE Today_Screen SHALL take as the current book the book on the User's Reading shelf in which the User most recently turned a page on the Reader_Screen (37.2). In Seed_Data this is Crime and Punishment.
5. WHILE read is equal to or greater than goal, THE Today_Screen SHALL show the Goal_Ring full, in place of the two pages-left lines the bold line "Today's goal is met" with "Your {s}-day streak is lit." under it, and in place of "Read the next {k} pages" the button "Keep reading" with the book-open icon.
6. THE Today_Screen SHALL show these blocks below the current book well, in this order: the Race block, only while the current book is in a running race of the User, headed "Race" with the link "See all {N} readers", where N is the race's number of readers written as a word ("four" in Seed_Data); the "Today's quests" block, with the link "See all quests" and the three quest rows of the Quests_Screen's Today block (29.1), with the same icons, texts, counts and bars; the "Friends" block, with the link "Open your club" and the Feed_Items of 27.12; the read-along well, for the read-along with the earliest start date on or after the Mock_Clock's date, left out while no such read-along exists, showing the read-along's cover, the eyebrow "Read-along · starts {date}" (day number and full month name, "3 May" in Seed_Data), the title ("Dracula by the calendar" in Seed_Data), the one-line description and the `.btn-cream` button "See the read-along"; and the "Your shelf" block, with the link "Open the library", holding a `.home` Niche with one Faceout per book on the User's Reading shelf, most recently read first, followed by the add slot (13.6), over a Ledge whose Brass_Plate is not a link and reads "{o} open · {f} finished" (spooky "{o} open · {f} laid to rest"), where o is the number of books on the Reading shelf and f the number of finished books (3 and 5 in Seed_Data).
7. WHEN the User presses a Feed_Item's kudos button, THE Cread_App SHALL at once toggle the button's pressed state (drawn in the `.clap[aria-pressed=true]` style of `app.css` and exposed to screen readers as pressed), add 1 to the shown count when the button becomes pressed and take 1 away when it is released, and send the new state to the Repository_Layer.
8. WHEN the User presses the current book's Faceout, THE Navigator SHALL open the Reader_Screen at the User's saved position in that book (37.10).
9. WHEN the User presses the Faceout of any other book in the "Your shelf" Niche, THE Navigator SHALL open the Book_Screen for that book (The Green Mummy or Pride and Prejudice in Seed_Data).
10. WHEN the User presses one of the Today_Screen's other Flow_Map_Controls, THE Navigator SHALL open its Flow_Map target: the profile link the Profile_Screen; the Inbox button the Inbox_Screen; the streak chip the Streak_Screen; "Read the next {k} pages" or "Keep reading" the Reader_Screen at the User's saved position in the current book (37.10); "See all {N} readers" the Races_Screen; "See all quests" the Quests_Screen; "Open your club" the Club_Screen; "See the read-along" the Read_Along_Screen; "Open the library" and the add slot the Library_Screen.
11. WHILE the Race block is shown, THE Today_Screen SHALL draw its Track with the fill reaching the User's Race_Position / P of the groove, one pin per race reader centred at that reader's Race_Position / P (the User's pin with the `ember` border, drawn over the others), and the Checkpoint markers of the same race's Track on the Races_Screen (47.1); and SHALL show under the Track the note "{name} is {d} pages ahead and left you a checkpoint at page {c}." with "{name} is {d} pages ahead" in bold, where name is the race reader with the lowest Race_Position above the User's, d the difference between the two Race_Positions ("page" when d is 1) and c the lowest Checkpoint above the User's Furthest_Page that this reader set for the User (Irisftw, 46 and 120 in Seed_Data), ending after "ahead." when this reader set no such Checkpoint, and reading "You lead the race." when no race reader's Race_Position is above the User's.
12. THE Today_Screen SHALL list the 3 newest Feed_Items from the Repository_Layer in the "Friends" block, newest first (the Seed_Data items of PixelPioneer, Irisftw and Marlow_reads), each showing the Other_Reader's avatar, the reader's name in bold followed by the event text, the detail line under it ("34 pages today · 2 h ago", "This morning" and "Yesterday" in Seed_Data), and a kudos button with the hands-clapping icon and the Feed_Item's kudos count (3, 7 and 1 in Seed_Data), shown pressed where the User has already given kudos.
13. IF the Repository_Layer rejects a kudos change, THEN THE Cread_App SHALL return that kudos button to the pressed state and count it had before the press and show one error line from the Copy_Table under the Feed_Item, stating that the kudos did not go through, in the `bad` colour token and announced to screen readers, until the User next presses that button or leaves the Today_Screen.

### Requirement 28: Streak and missed day (screens 11 and 12)

**User Story:** As a reader, I want my streak shown as a candle with a calendar and a fair way back after a missed day, so that one bad day does not erase my habit.

#### Acceptance Criteria

1. WHEN today's pages read (37.9) become equal to or greater than the daily goal saved in the Local_Store, by a page read or by a lower goal being saved, THE Streak_Engine SHALL mark today a Lit_Day and keep it a Lit_Day until the local midnight that ends it on the Mock_Clock, also if the goal is raised later that day.
2. THE Streak_Engine SHALL compute the current streak as the number of consecutive local calendar days on the Mock_Clock, each a Lit_Day or a frozen day, in the run that ends today when today is a Lit_Day and ends yesterday otherwise, giving 0 when that last day is a Missed_Day.
3. WHEN a local calendar day ends as a Missed_Day directly after a Lit_Day or a frozen day, THE Streak_Engine SHALL hold that day as the Open_Missed_Day and accept one Freeze for it until the local midnight that ends the following day on the Mock_Clock.
4. IF the Repository_Layer is asked to spend a Freeze while no Open_Missed_Day exists (the local midnight after the Missed_Day has passed, the Missed_Day followed another Missed_Day, or yesterday was a Lit_Day or frozen), THEN THE Streak_Engine SHALL refuse the Freeze, leave the Freezes in store unchanged, and keep the run before each closed Missed_Day apart from every later run.
5. THE Streak_Engine SHALL keep the longest streak equal to the highest current streak ever reached, starting from the Seed_Data value of criterion 18, and SHALL never lower it.
6. WHILE an Open_Missed_Day exists and the store holds at least one Freeze, WHEN the User spends a Freeze, THE Streak_Engine SHALL lower the Freezes in store by exactly 1 and mark the Open_Missed_Day frozen, so that the current streak becomes s + 1, or s + 2 when today is already a Lit_Day, where s is the length of the run that ended on the day before the Open_Missed_Day.
7. WHILE the User's XP_Balance is 200 or more, WHEN the User presses "Buy for 200 XP", THE Mock_Backend SHALL lower the XP_Balance by 200 and add exactly one Freeze to the store, with no upper limit on the Freezes in store and with the User's weekly league XP unchanged.
8. IF the User's XP_Balance is below 200, THEN THE Streak_Screen SHALL show "Buy for 200 XP" disabled, in the `.btn-sm[disabled]` style and with the disabled accessibility state, so that pressing it calls no Repository_Layer method and changes no data.
9. THE Streak_Screen SHALL show a header with a Back control and the title "Streak", then the candle box holding the Candle on its dish (Requirement 12), "{s} days" (spooky "{s} nights"; "1 day" and "1 night" when s is 1) with s the current streak, and the line "Tonight's candle goes out at midnight. {k} pages relight it." ("1 page relights it" when k is 1) with k the daily goal minus today's pages read while today is not a Lit_Day, or "Today's candle is lit. Tomorrow, {goal} pages keep it burning." while today is a Lit_Day, with the candle box labelled "{s} day streak" for screen readers.
10. THE Streak_Screen SHALL show, under the calendar, four rows in this order: the snowflake icon, "{f} freezes in store" ("1 freeze in store" when f is 1) with f the Freezes in store, "A freeze covers one missed day" and the small coal button "Buy for 200 XP" as a Done_Control with the confirmation text "{f+1} in store", after whose success the row title shows the new count and which shows "Buy for 200 XP" again the next time the Streak_Screen opens; PixelPioneer's avatar, "{d} days with PixelPioneer" ("1 day" when d is 1) with d the Friend_Streak, and "A friend streak needs both of you", opening the Friend_Screen for PixelPioneer; the small gold Wax_Seal with the fire-simple emblem, "Next wax seal at {t} days" and "{t−s} days to go" ("1 day to go" when t − s is 1), with t the lowest of the Streak seal thresholds 7, 30, 100 and 365 that is above the longest streak, opening the Seals_Screen, the whole row left out when the longest streak is 365 or more; and the fire-simple icon, "If you miss a day" and "What the morning after looks like", opening the Lapsed_Screen.
11. WHEN the Lapsed_Screen opens while an Open_Missed_Day exists, THE Lapsed_Screen SHALL show on the `coal` background: the unlit Candle on its dish (12.4, 12.7); the centred heading "Your candle went out" (spooky "The candle is out"); the centred lead "Nothing was read yesterday." followed by the bold "It had burned for {s} days.", with s the length of the run that ended on the day before the Open_Missed_Day; the stat "{s}" labelled "Days, your longest yet" (spooky "Nights, your longest yet") when s equals the longest streak and "Days" (spooky "Nights") otherwise, and the stat "{f}" labelled "Freezes in store"; the rule panel with a snowflake icon and "A freeze covers one missed day. Spend one before midnight and the {s} days stand."; and the foot with the cream button "Spend a freeze" with a snowflake icon and the text link "Light a new candle: read {goal} pages", with goal the daily goal in the Local_Store; and SHALL use the singular forms "day", "Day", "Night", "the 1 day stands" and "Freeze in store" where the number is 1.
12. WHILE an Open_Missed_Day exists and the store holds at least one Freeze, WHEN the User presses "Spend a freeze" on the Lapsed_Screen, THE Cread_App SHALL spend the Freeze on the Open_Missed_Day through the Repository_Layer (criterion 6) and, after the call succeeds, put the button in the Done_State with "Freeze spent. The {s} days stand" ("The 1 day stands" when s is 1) and show "{f−1}" in the Freezes stat, leaving every other text on the screen as it was, while a refused or failed call follows 10.8 and 10.11.
13. IF the store holds no Freeze, THEN THE Lapsed_Screen SHALL show "Spend a freeze" disabled, in the `.btn[disabled]` style and with the disabled accessibility state, so that pressing it calls no Repository_Layer method and changes no data.
14. WHEN the User presses "Light a new candle: read {goal} pages", THE Navigator SHALL open the Reader_Screen at the current book (27.4) at the User's saved position in it (37.10), without spending a Freeze or changing the streak.
15. WHILE the session is signed in with onboarding finished, WHEN the Cread_App launches or returns to the foreground and an Open_Missed_Day exists for which the Lapsed_Screen has not yet been shown, THE Navigator SHALL open the Lapsed_Screen over the screen that the launch or return shows (the Today_Screen at launch, 16.11), so that the platform back gesture or button leads to that screen and the Lapsed_Screen opens this way at most once per Open_Missed_Day.
16. WHEN the Lapsed_Screen opens while no Open_Missed_Day exists, as it does from the Streak_Screen's "If you miss a day" row, THE Lapsed_Screen SHALL show the elements of criterion 11 as a preview of the morning after a missed day, with s the current streak, f the Freezes in store and "Spend a freeze" disabled as in criterion 13, so that the preview spends no Freeze ("14", "Days, your longest yet" and "2" at the Demo_Date).
17. THE Streak_Screen SHALL show, under the candle box, the calendar of the Mock_Clock's current month: the block header "{Month}" (the full month name, for example "April") with "{r} days read · {z} freezes" ("1 day read" and "1 freeze" when the number is 1), where r counts the Lit_Days and z the frozen days of that month up to today; and a seven-column grid headed M T W T F S S (Monday first) with an empty cell for each weekday before the 1st, each Lit_Day as a 36 pt `coal` disc with its day number in `cream`, each frozen day as the same disc with a snowflake icon in place of its number, today ringed 2 pt in the `ember` token (over the disc when today is a Lit_Day), and every other day as its plain number, with the grid labelled for screen readers with the month, the days read, the frozen days and today, as the Prototype's calendar label is.
18. THE Mock_Backend SHALL seed the User's streak history relative to the Mock_Clock's today (77.4) as Lit_Days on the 14th to the 7th and the 5th to the 1st days before today, a frozen day on the 6th day before today, a Missed_Day on the 15th day before today, 8 pages read today, a longest streak of 14, 2 Freezes in store, an XP_Balance of 388, and PixelPioneer's Lit_Days on each of the 9 days before today and not on the 10th, so that at the Demo_Date the calendar shows 1 to 6 and 8 to 12 April lit, 7 April frozen, 13 April ringed and "11 days read · 1 freeze", the current streak is 14 and the Friend_Streak is 9.

### Requirement 29: Quests and the weekly hunt (screen 13)

**User Story:** As a reader, I want small daily quests and a weekly hunt in the text, so that each session has a small goal of its own.

#### Acceptance Criteria

1. THE Quests_Screen SHALL show, below the header "Quests" with its Back control (Requirement 16), the block headed "Today" with "{h} h left" (h = the whole hours from the Mock_Clock's time to the next local midnight, rounded down: 14 at the Demo_Date) and three quest rows, the same rows that the Today_Screen's "Today's quests" block shows (27.6). Each row SHALL show its icon, its title, the count "{progress}/{target}" and a progress bar filled to progress ÷ target of its width, with progress counted since the last local midnight on the Mock_Clock: "Read {goal} pages" (book-open icon; progress = the Canonical_Pages the User read in all books, target = the daily goal), "Pass one checkpoint" (flag-checkered icon; progress = the Checkpoints the User passed, target 1) and "Read 60 pages with PixelPioneer" followed by the "Together" tag in capitals (PixelPioneer's avatar; progress = the pages the User read plus the pages PixelPioneer read, target 60).
2. THE Quests_Screen SHALL show the weekly hunt well with the eyebrow "This week's hunt", the heading "Find the line", the paper scrap (`.scrap`) reading "{clue} Find the sentence and tap it." with the Current_Hunt_Line's clue ("A young man's room is compared to a piece of furniture." in Seed_Data), five diamond pips of which the first n are lit (`.pips i.on`) beside "{n} of 5 lines found" (n = the Hunt_Lines found this week, 0 to 5; 2 in Seed_Data), and the cream button "Open the book to hunt" with the magnifying-glass icon.
3. THE Quests_Screen SHALL show the month seal block headed "{Month} seal" (the full English name of the Mock_Clock's current month) with "{d} days left" (d = the number of days in that month minus today's day of the month: 17 at the Demo_Date), the small moss Wax_Seal with the book-open emblem (11.4), "Read 300 pages in {Month}", the count "{r}/300" (r = the smaller of 300 and the Canonical_Pages the User read since 00:00 on the 1st of the month; 212 in Seed_Data) and a bar filled to r ÷ 300 of its width.
4. WHEN the User presses "Open the book to hunt", THE Navigator SHALL open the Reader_Screen in Hunt_Mode on the book of the Current_Hunt_Line (Crime and Punishment in Seed_Data), at the Screen_Page that holds the first word of its target sentence, without changing the position saved for that book (37.10) during Hunt_Mode.
5. WHILE the Reader_Screen is in Hunt_Mode, THE Reader_Screen SHALL show the hunt bar placed over the top of the page as `.hunt-bar` places it, with the page text moved down below the bar as `.hunting .page` does so that no text sits under the bar, holding the eyebrow "This week's hunt", "{clue} Tap the sentence." with the Current_Hunt_Line's clue, the small button "Back to quests", and a message line that holds the response to the User's latest guess in this Hunt_Mode (criteria 6, 7 and 12) or, before any guess, "Found. {n} of 5 lines this week." if the Current_Hunt_Line is already found and otherwise nothing, taking no space.
6. WHILE in Hunt_Mode, WHEN the User taps the target sentence of the Current_Hunt_Line, THE Reader_Screen SHALL highlight the sentence with the Prototype's `#huntLine.found` highlight, kept for as long as the line is found, and show "Found. {n} of 5 lines this week." in the message line, with n the week's found count including this line (3 from Seed_Data), at once if the line was already found and otherwise only after one Repository_Layer call has added the found line, ignoring further taps on the sentence while that call is pending.
7. WHILE in Hunt_Mode, WHEN the User taps inside a paragraph of the page but outside the target sentence (including on a word marked for the dictionary), THE Reader_Screen SHALL show the Current_Hunt_Line's miss hint in the message line ("Not this one. Look for a room that is likened to furniture." in Seed_Data) and, unless the Motion_Policy is on, shake that paragraph with the Prototype's `miss` animation (300 ms: 4 pt left at 25 %, 4 pt right at 75 %, back at 100 %), starting the shake again on each miss.
8. WHEN the Reader_Screen stops being the current screen while in Hunt_Mode (through "Back to quests", a Back gesture, the Android back button or any other navigation), THE Reader_Screen SHALL end Hunt_Mode, so that when a control other than "Open the book to hunt" next opens the Reader_Screen it shows no hunt bar and handles taps as 37.4, 37.5 and 38.2 state.
9. WHILE a daily quest's progress is at or above its target, THE Quests_Screen and the Today_Screen SHALL show that quest's bar full and its count as "{target}/{target}" (for example "20/20" after 25 pages with a daily goal of 20).
10. WHILE in Hunt_Mode, THE Reader_Screen SHALL treat each tap on the page only as a hunt guess under criteria 6 and 7, do nothing for a tap outside every paragraph, and SHALL NOT open the Reader_Menu_Screen (37.4), the Dictionary_Sheet (38.2) or a margin note (38.6), nor respond to presses on the margin note buttons or the footer (37.7).
11. WHEN the User presses "Back to quests" in the hunt bar, THE Navigator SHALL open the Quests_Screen, returning to its earlier Navigation_History entry where it has one (16.14).
12. IF the Repository_Layer call that adds a found line fails, THEN THE Reader_Screen SHALL leave the target sentence unhighlighted, show in the message line a line from the Copy_Table stating that the find was not saved, keep the found count on the Quests_Screen unchanged, and try the call again on a further tap on the sentence.

### Requirement 30: Inbox (screen 14)

**User Story:** As a reader, I want every message to carry its one action, so that I can answer without hunting for the right screen.

#### Acceptance Criteria

1. THE Inbox_Screen SHALL show the header "Inbox" with a Back control and, under it, one row per Inbox_Item from the Repository_Layer, newest first by creation time (Inbox_Items created at the same moment in the order the Repository_Layer returns them), each row holding from left to right: a 36 pt round avatar of the Other_Reader the item is from (a photo or a letter avatar), or, for a news item (a league move, claps for a streak or club notes waiting), a 36 pt `coal` tile with 12 pt corner radii holding the item's row icon; the message, with the first Other_Reader it names in bold or, where it names none, the league place or book title it reports in bold; under the message, a time line holding the item's detail, " · " and its Relative_Time with the first letter in lower case, or the Relative_Time alone for an item with no detail; and exactly one action, either a small coal button (`btn-sm coal`) with a visible label or a caret-right icon button (`icon-btn pb`) with an accessibility label.
2. WHILE the Mock_Clock is pinned to the Demo_Date and no seeded Inbox_Item has been answered, THE Inbox_Screen SHALL show these nine Seed_Data rows in this order, with the same wording in the Day_Theme and the Spooky_Theme: (1) Irisftw's photo avatar, "**Irisftw** set a checkpoint for you at page 120.", "10 min ago" and "Answer it", opening the Checkpoint_Screen for Irisftw's Checkpoint at page 120 of Crime and Punishment; (2) PixelPioneer's photo avatar, "**PixelPioneer** nudged you: " followed by "Chapter 6 tonight?" in straight double quotes, "1 h ago" and "Read now", opening the Reader_Screen at the User's position in Dracula, the Night Shift club book the nudge is about; (3) PixelPioneer's photo avatar, "**PixelPioneer** asks to swap for your paper Dracula.", "2 h ago" and "Answer", opening the Swap_Offer_Screen for that Swap_Request; (4) Irisftw's photo avatar, "**Irisftw** invites you to race Pride and Prejudice.", "4 weeks, even start · 3 h ago" and "Join"; (5) Clerval's letter avatar "C", "**Clerval** wants to be friends.", "3 h ago" and "Accept"; (6) Clerval's letter avatar "C", "**Clerval** did not answer your request for Heart of Darkness in 7 days.", "Your request place is free again · yesterday" and the icon button "Open the exchange", opening the Exchange_Screen; (7) the ranking icon, "You moved up to **7th** in Cloth League.", "Yesterday" and the icon button "Open the league", opening the League_Screen; (8) the hands-clapping icon, "**Irisftw** and 2 others clapped for your 14-day streak.", "Yesterday" and the icon button "Open the streak", opening the Streak_Screen; (9) the lock-simple icon, "5 club notes wait in chapter 7 of **Dracula**.", "2 days ago" and the icon button "Open the club", opening the Club_Screen for Night Shift.
3. WHEN the User presses "Join" on a race invite, THE Cread_App SHALL add the User to the invite's race through the Repository_Layer, so that the Races_Screen shows that race's well (47.1) with the User among its readers, and act as a Done_Control with "You are in" (10.7 to 10.11).
4. WHEN the User presses "Accept" on a friend request, THE Cread_App SHALL accept the request through the Repository_Layer with the effects of 61.5, and act as a Done_Control with "Friends" (10.7 to 10.11).
5. WHILE the Swap_Request of an Inbox_Item has been agreed to (59.3) or declined (59.4), on whichever screen it was answered, THE Inbox_Screen SHALL show that item's small coal button enabled, in place of "Answer", labelled either "Agreed" and opening the Swap_Done_Screen for the agreed Swap, or "Declined" and opening the Exchange_Screen.
6. WHEN the Inbox_Screen shows its list of Inbox_Items, THE Cread_App SHALL mark every listed Inbox_Item read through the Repository_Layer.
7. WHILE no Inbox_Item is an Unread_Item, THE Today_Screen SHALL hide the unread dot on its Inbox button and label the button "Inbox" (27.2, where {n} is the number of Unread_Items).
8. THE Mock_Backend SHALL seed the checkpoint, nudge and swap request Inbox_Items of 30.2 as Unread_Items and the other six seeded Inbox_Items as read, so that the Today_Screen shows the unread dot and the label "Inbox, 3 new" until the User first opens the Inbox_Screen.
9. WHILE an Inbox_Item's race invite has been joined, or its friend request has been accepted or declined (including a request answered on the Friends_Screen, 61.4), THE Inbox_Screen SHALL show that item's button in the Done_State with "You are in" for a joined race, "Friends" for an accepted request or "Declined" for a declined request.

### Requirement 31: Library (screen 15)

**User Story:** As a reader, I want my open, finished, next and paper books on shelves with the catalogue below, so that my whole library is one screen.

#### Acceptance Criteria

1. THE Library_Screen SHALL show the title "Library", a search field with the placeholder "Search 70,000 books", and a bookcase of three Niches: Reading (Faceouts with bookmark tabs, plate "Reading · {n}"), Finished (Spines with the finished marker, plate "Finished · {n}" linking to the Shelf_Screen) and Up next (add slot and Spines, plate "Up next · {n}" linking to the Shelf_Screen).
2. THE Library_Screen SHALL show a second bookcase with the User's Paper_Shelf Spines (open-to-swap dots) and the plate "On paper · {n}" (spooky "In the flesh · {n}") linking to the Exchange_Screen.
3. THE Library_Screen SHALL show the "Catalogue" block with "6 drawers" and the drawers Short reads, Gothic, Russian novels, Mystery, Adventure and Poetry (spooky: Ghost stories, Vampires, Haunted houses, Mad science, Weird tales, Graveyard verse).
4. WHEN the User presses the Faceout of the current book (Requirement 27), THE Navigator SHALL open the Reader_Screen.
5. WHEN the User presses another Reading Faceout, THE Navigator SHALL open the Book_Screen for that book, as the Flow_Map lists.
6. WHEN the User presses a Spine in the Finished or Up next Niche, THE Navigator SHALL open the Book_Screen for that book.
7. WHEN the User presses a Spine in the paper bookcase, THE Navigator SHALL open the Exchange_Screen.
8. WHEN the User submits a non-empty search, THE Navigator SHALL open the Drawer_Screen titled with the query in curly quotes (“{q}”) and the lead "{n} cards match. Shortest first.", listing the Mock_Backend's matching Catalogue_Books.
9. WHEN the User presses a drawer or the add slot, THE Navigator SHALL open the Drawer_Screen for that drawer (the add slot opens Short reads).

### Requirement 32: Whole shelf (screen 16)

**User Story:** As a reader with many finished books, I want the whole shelf to wrap onto planks I can sort, so that a year of reading looks like a full bookcase.

#### Acceptance Criteria

1. THE Shelf_Screen SHALL show the shelf whose plate was pressed (Finished, or Up next) with that shelf's name as the heading (Finished, spooky "Laid to rest"; Up next, spooky "Waiting"), an add button to the Drawer_Screen, the Spines / Covers segmented control, the sort button and the live note "{n} books, {order}."
2. THE Shelf_Layout SHALL lay the books out on planks as wide as the bookcase minus 40 pt, standing each Spine in its width plus 3 pt.
3. WHEN laying out plank r (counting from 0) in Spines view, THE Shelf_Layout SHALL, where r mod 3 = 1 and more than 6 books are left, reserve 164 pt and end the plank with a pile of the next 3 books lying flat; and where r mod 3 = 2 and more than 3 books are left, reserve 24 pt and lean the plank's last standing book when the plank stands more than 2 books.
4. WHILE in Covers view, THE Shelf_Layout SHALL stand 3 covers per plank.
5. FOR ALL lists of books and widths, THE Shelf_Layout SHALL place every book exactly once, in the sort order, and keep the standing widths of each plank within the plank width minus the reserved space.
6. WHEN the User presses the sort button, THE Shelf_Screen SHALL cycle the order Newest ("the newest first"), Author ("by author, A to Z", by surname then title) and Title ("by title, A to Z"), ignoring a leading "The" in titles, and lay the shelf out again.
7. THE Shelf_Screen SHALL label each plank's Brass_Plate with the range of the plank's books: for Newest, the month and year of finishing ("Apr 2027", "Mar – Apr 2027" or "Dec 2027 – Jan 2028"); for Author, the first three letters of the surnames in capitals ("AUS – DIC"); for Title, the first letters ("A – C"); a single value when both ends match.
8. THE Shelf_Screen SHALL give the sort button the accessibility label "Sorted {order}. Change the order".
9. WHILE the Motion_Policy is off, THE Shelf_Screen SHALL drop each book onto its plank with the `shelve` animation (0.42 s, 24 ms later per book).
10. WHEN the User presses a Spine or cover on the Shelf_Screen, THE Navigator SHALL open the Book_Screen for that book.

### Requirement 33: Catalogue drawer (screen 17)

**User Story:** As a reader, I want a collection to open as a drawer of index cards, shortest first, so that I can pick something that fits the time I have.

#### Acceptance Criteria

1. THE Drawer_Screen SHALL show the drawer's name as the heading, a lead line ("38 stories under 20 minutes. Shortest first." for Short reads, with its spooky wording) and the drawer's index cards sorted by reading time, shortest first.
2. THE Drawer_Screen SHALL draw each index card as a Library_Card with the head "{DRAWER} · {mm} MIN", the title, "{author} · {year}" and the foot "{pages} pages · {c} checkpoint(s)" with "Add to shelf".
3. WHEN a card's book has a Book_Screen in the catalogue, THE Drawer_Screen SHALL make the card's title a link to that Book_Screen.
4. WHEN the User presses "Add to shelf", THE Cread_App SHALL add the book to the User's Up next shelf through the Repository_Layer and act as a Done_Control with "On your shelf".
5. THE Mock_Backend SHALL provide index cards for all six drawers, with the Prototype's four Short reads cards (day) and four Ghost stories cards (night) as Seed_Data.

### Requirement 34: Book page (screen 18)

**User Story:** As a reader, I want a book's own page with its one main action and the ways to read with others, so that I can decide how to read it.

#### Acceptance Criteria

1. THE Book_Screen SHALL show the book that was pressed: cover, full title, "{author} · {year}", "{P} pages · about {h} hour(s)" and the checkpoint line, a progress bar and a state line, from the book's catalogue metadata (`META` in `app.js` for Seed_Data).
2. THE Book_Screen SHALL compute h as P / 45 rounded, at least 1, with "hour" when h is 1; and the checkpoint line as "{c} checkpoint" when P is below 30 or "{c} checkpoints, one every 20 pages" otherwise, with c from Requirement 41.
3. WHILE the User is reading the book at Canonical_Page p, THE Book_Screen SHALL show the bar at p / P, the state "Page {p} of {P}", the main button "Continue at page {p}" and the second button "Daily parts" (calendar icon) acting as a Done_Control with "On: a part each morning".
4. WHILE the book is finished, THE Book_Screen SHALL show the bar full, the state "Finished", the main button "Read it again" and the second button "Share my card" acting as a Done_Control with "Card copied to share".
5. WHILE the book is on Up next, THE Book_Screen SHALL hide the bar and show the state "On your Up next", the main button "Start reading" and the second button "Off Up next" (minus icon) acting as a Done_Control with "Taken off Up next" that removes the book from Up next.
6. WHILE the book is on none of the User's shelves, THE Book_Screen SHALL hide the bar and show the state "In the catalogue", the main button "Start reading" and the second button "Add to Up next" (plus icon) acting as a Done_Control with "On your Up next" that adds the book to Up next.
7. WHEN the User presses the main button of a Bundled_Book, THE Navigator SHALL open the Reader_Screen at the User's position in that book.
8. IF the User presses the main button of a Catalogue_Book that is not a Bundled_Book, THEN THE Book_Screen SHALL keep the User on the Book_Screen and show the line "This book's text is not in this build yet." under the button.
9. WHEN the User presses "Start a race", THE Navigator SHALL open the New_Race_Screen with this book chosen.
10. WHERE the Mock_Backend holds borrow history for the book, THE Book_Screen SHALL show the "Borrowed before you" block with "{n} friends" and a borrow Library_Card with dated Stamps and one ruled line per borrower.
11. THE Book_Screen SHALL show the "About the book" block with the book's one-line description.

### Requirement 35: Bundled books and the text pipeline

**User Story:** As a reader, I want real books to read on the device, so that the reader, search, notes and checkpoints work on real text.

#### Acceptance Criteria

1. THE Cread_App SHALL bundle the full text of at least these Bundled_Books: The Happy Prince and Other Tales, Rip Van Winkle, The Tale of Peter Rabbit, The Cask of Amontillado, The Masque of the Red Death, The Yellow Wallpaper, Crime and Punishment, Dracula, Pride and Prejudice and The Green Mummy.
2. THE Text_Pipeline SHALL read each book's Project Gutenberg plain-text file and record the Project Gutenberg ebook number as the book's text source.
3. THE Text_Pipeline SHALL remove the Project Gutenberg header and footer, so that the reading text holds only the work.
4. THE Text_Pipeline SHALL output, per book, the paragraphs in order, each part and chapter heading with its character offset, and the book's Canonical_Page boundaries.
5. FOR ALL Bundled_Books, joining the Text_Pipeline's paragraphs SHALL give back the work's text with the original paragraph order and words (round trip, ignoring whitespace normalisation).
6. THE Text_Pipeline SHALL be a script in `cread/scripts/` that rebuilds every Bundled_Book with one command from source files kept in the repository.
7. THE Cread_App SHALL ship the real cover image of every Catalogue_Book from `design/img/`, and SHALL draw a cover image wherever the Prototype draws a cover.
8. THE Cread_App SHALL ship one author portrait for each Bundled_Book that has a Checkpoint, using `design/img/dostoevsky.png` for Fyodor Dostoevsky.
9. IF a Bundled_Book has no author portrait asset, THEN THE Checkpoint_Screen SHALL draw the author name plate on an empty stage instead of a portrait.

### Requirement 36: Pagination

**User Story:** As a reader, I want the text paged to my screen and settings while page numbers stay the same for everyone, so that notes, checkpoints and races line up between friends.

#### Acceptance Criteria

1. THE Pagination_Engine SHALL split each Bundled_Book into exactly the number of Canonical_Pages given by the book's catalogue page count (for example 430 for Crime and Punishment), breaking only between words and keeping page lengths within 15 % of the mean.
2. THE Pagination_Engine SHALL assign each character offset of a Bundled_Book to exactly one Canonical_Page, independent of device, font, size and spacing.
3. THE Pagination_Engine SHALL split the text into Screen_Pages that fit the Reader_Screen's text area for the current device size and reading aids, breaking only between words.
4. FOR ALL Bundled_Books and reading aid settings, joining the Screen_Pages SHALL give back the book's full text with no character lost or repeated.
5. FOR ALL Screen_Pages, THE Pagination_Engine SHALL produce text whose rendered height fits the Reader_Screen's text area.
6. WHEN the reading aids or the screen size change, THE Pagination_Engine SHALL paginate again and open the Screen_Page that holds the first character the User was reading.
7. THE Reader_Screen SHALL show positions as Canonical_Page numbers ("Page {p} of {P}") and percentages of Canonical_Pages read.
8. THE Pagination_Engine SHALL paginate the next 3 Screen_Pages ahead of the User's position before the User reaches those pages, so that a page turn shows text within one frame.

### Requirement 37: Reader page (screen 19)

**User Story:** As a reader, I want a bare page I can turn, with friends' notes in the margin, so that reading feels like reading a book.

#### Acceptance Criteria

1. THE Reader_Screen SHALL show the current Screen_Page in the reading aids' typeface, size, spacing and paper, with the system status bar hidden and no status bar fade, header or Tab_Bar.
2. WHEN the User swipes left or right, THE Reader_Screen SHALL turn to the next or previous Screen_Page with a transform-only page-turn animation (none while the Motion_Policy is on).
3. THE Reader_Screen SHALL offer screen-reader actions "Next page" and "Previous page".
4. WHEN the User taps the page where no word, note or sheet is open, THE Navigator SHALL open the Reader_Menu_Screen.
5. WHEN the User taps the page while the Dictionary_Sheet or a margin note is open, THE Reader_Screen SHALL close the Dictionary_Sheet or the note instead of opening the menu.
6. THE Reader_Screen SHALL show the footer "Checkpoint in {k} pages" (k = Canonical_Pages to the next unpassed Checkpoint) with the percentage read, and the pace strip with one marker per race reader's position when the book is in a race.
7. WHEN the User presses the footer, THE Navigator SHALL open the Checkpoint_Screen for the next Checkpoint.
8. WHEN the User first turns past the end of a Canonical_Page that holds an unpassed Checkpoint, THE Navigator SHALL open the Checkpoint_Screen for that Checkpoint.
9. WHEN the User turns past the end of a Canonical_Page for the first time, THE Repository_Layer SHALL record the new Furthest_Page and add the page to today's pages read.
10. THE Reader_Screen SHALL save the User's position (character offset) in each Bundled_Book, and SHALL open the book at that position the next time.
11. WHILE the Spooky_Theme is active, THE Reader_Screen SHALL keep the page clean: one small cobweb in a corner and no fog, moving light or spiders.

### Requirement 38: Dictionary and margin notes on the page

**User Story:** As a reader, I want to look up hard words and see friends' notes on the line they wrote them on, so that old books are easier and less lonely.

#### Acceptance Criteria

1. THE Reader_Screen SHALL mark each word on the page that has an entry in the dictionary repository, styled as the Prototype's `.w` buttons.
2. WHEN the User taps a marked word, THE Reader_Screen SHALL highlight the word and open the Dictionary_Sheet with the word, its part of speech, its definition, the line "On this page: {context}", a "Hear the word" button, a "Close dictionary" button and "Save word for review".
3. WHEN the User presses "Hear the word", THE Device_Services SHALL speak the word with the device speech engine.
4. WHEN the User presses "Save word for review", THE Repository_Layer SHALL save the word with its book and Canonical_Page, and the button SHALL show "Saved. Back tomorrow as a card" in the pressed state; a second press SHALL remove the word and restore the label.
5. THE Reader_Screen SHALL show a margin note button with the writer's avatar beside each line that holds a note the User may read (Requirement 51).
6. WHEN the User presses a margin note button, THE Reader_Screen SHALL toggle a note bubble reading "{writer} · on this line" and the note text, and SHALL close the Dictionary_Sheet.
7. WHILE the Spooky_Theme is active, THE Reader_Screen SHALL draw margin note avatars greyed with a pale glow and a 3.6 s hover bob, and SHALL reveal a note bubble with the 0.9 s ink-bleed animation.

### Requirement 39: Reader menu and search in the book (screens 20 and 21)

**User Story:** As a reader, I want one tap to show where I and my race stand, and a search that cannot spoil the book, so that I can find my way without reading ahead.

#### Acceptance Criteria

1. THE Reader_Menu_Screen SHALL show a top row with "Close the book", the book title, "Search in the book", "Reading aids" and "About this book" buttons; a zoomed-out view of the current Screen_Page between two side pages, with "Page {p} of {P}" and the percentage; the race Track when the book is in a race; the actions Contents, "Notes · {n}", "Words · {n}" and Hunt; and "Checkpoint in {k} pages".
2. WHEN the User presses the zoomed-out page, THE Navigator SHALL return to the Reader_Screen.
3. WHEN the User presses "Notes · {n}", THE Navigator SHALL open the Contents_Screen on its Notes tab.
4. THE Book_Search_Screen SHALL show a search field labelled "Search in {title}" and, for a query, the lead "{n} places up to page {p}." with p the User's Furthest_Page.
5. WHEN the User enters a query, THE Book_Search_Screen SHALL list every case-insensitive occurrence in Canonical_Pages up to the Furthest_Page, each with its Canonical_Page number, a snippet with the match highlighted and the part and chapter.
6. THE Book_Search_Screen SHALL show the locked panel "{m} more past your page" (spooky "{m} more lie ahead") with "They appear as you reach them.", where m counts the occurrences after the Furthest_Page, without showing their text.
7. FOR ALL queries and positions, THE Book_Search_Screen SHALL show results that all lie at or before the Furthest_Page, and the shown results plus m SHALL equal all occurrences in the book.
8. WHEN the User presses a result, THE Navigator SHALL open the Reader_Screen at the Screen_Page holding that occurrence.

### Requirement 40: Contents (screen 22)

**User Story:** As a reader, I want each chapter with its checkpoint and the friends in it, plus my notes and words, so that I can see the shape of the book.

#### Acceptance Criteria

1. THE Contents_Screen SHALL show the segmented control Chapters, "Notes · {n}" and "Words · {n}", one panel at a time.
2. THE Chapters panel SHALL list parts and chapters from the Text_Pipeline with a status mark (passed check, current book-open, or empty), "Page {p}" with "checkpoint passed" when passed, the avatars of friends now in that chapter, the current chapter as "You are on page {p} · checkpoint at {c}", later parts collapsed into one row with their page count, and "The last page" row ("Page {P} · the book is stamped on your card").
3. WHEN the User presses a chapter row, THE Navigator SHALL open the Reader_Screen at the start of that chapter.
4. WHEN the User presses "The last page", THE Navigator SHALL open the Finished_Screen.
5. THE Notes panel SHALL list the notes on this book the User may read, each with avatar, writer ("You" for the User), page and text, opening the Reader_Screen at the note; a locked panel "{n} notes wait past page {p}"; and "Leave a note on page {p}" opening the Note_Screen for the User's current page.
6. THE Words panel SHALL list the words saved from this book with "Page {p} · due today" or the due date, each opening the Words_Screen.

### Requirement 41: Checkpoint placement and questions

**User Story:** As a reader, I want a checkpoint every 20 pages with a question taken from what I just read, so that no book needs hand-made content and nobody can skim past.

#### Acceptance Criteria

1. THE Checkpoint_Engine SHALL place c = max(1, round(P / 20)) automatic Checkpoints in a book of P Canonical_Pages, rounding halves up, at Canonical_Pages min(20k, P) for k = 1 to c.
2. FOR ALL page counts P of 1 or more, THE Checkpoint_Engine SHALL return c strictly increasing Checkpoint pages, each between 1 and P, with the last at or before P.
3. THE Checkpoint_Engine SHALL generate each automatic Checkpoint's question from a sentence in the Canonical_Pages since the previous Checkpoint: the sentence with one word of 5 or more letters blanked out, the blanked word as the right answer and two other words of the same pages as the wrong answers.
4. FOR ALL generated questions, the right answer SHALL appear at the blank in the source sentence, the two wrong answers SHALL differ from the right answer, and the question SHALL name the Canonical_Page of the source sentence as the page that holds the answer.
5. FOR ALL Bundled_Books, THE Checkpoint_Engine SHALL generate the same questions for the same book (deterministic).
6. WHERE a friend has set a Checkpoint at a Canonical_Page, THE Checkpoint_Engine SHALL use the friend's question at that page.
7. THE Mock_Backend SHALL seed Irisftw's Checkpoint at page 120 of Crime and Punishment with the Prototype's question, answers and explanation.
8. WHILE a Checkpoint before a Canonical_Page is unpassed, THE Mock_Backend SHALL leave the pages after that Checkpoint out of the User's race position and league XP.
9. WHEN the User passes a Checkpoint, THE Mock_Backend SHALL count the pages the User has read past that Checkpoint toward the race position and add 30 XP.

### Requirement 42: Reading aids (screen 23)

**User Story:** As a reader with dyslexia or low vision, I want to change the typeface, size, spacing and paper and turn on line focus and read-aloud, so that the page reads well for me.

#### Acceptance Criteria

1. THE Aids_Screen SHALL show a page preview over the aids panel with: Typeface (Literata, Atkinson, Lexend, each set in its own face), Text size (− and + buttons labelled "Smaller text" and "Larger text" around "{s} pt"), Spacing (Tight, Normal, Wide), Paper (Aged `#d8c8b2`, Night `#262420`, Sharp `#fbf6ec` swatches), and the switches Line focus and Read aloud.
2. THE Aids_Screen SHALL keep the text size between 15 and 26 pt in steps of 1, starting at 19 pt.
3. THE Aids_Screen SHALL set spacing as: Tight line height 1.45 with a 1.5 em first-line indent; Normal line height 1.62 with a 1.5 em indent; Wide line height 1.95, letter spacing 0.035 em, word spacing 0.14 em, paragraph spacing 0.7 em and no indent.
4. WHEN the User changes an aid, THE Aids_Screen SHALL apply the change to the preview at once, save the change in the Local_Store and apply the change to the Reader_Screen.
5. WHILE Line focus is on, THE Reader_Screen SHALL dim the text outside a band one line tall, as the Prototype's focus band, and SHALL move the band to the line under the User's vertical drag on the band.
6. WHEN the User turns Read aloud on, THE Reader_Screen SHALL speak the current Screen_Page from its first word with the device speech engine, highlight the word being spoken, and continue onto the next Screen_Pages until Read aloud is turned off or the chapter ends.
7. WHEN the User turns Read aloud on in the Aids_Screen preview, THE Aids_Screen SHALL highlight the preview's words one by one every 300 ms, and SHALL turn the switch off after the last word.
8. THE Settings_Screen "Reading aids" row SHALL show the saved typeface and spacing (for example "Literata, normal").

### Requirement 43: Checkpoint (screen 24)

**User Story:** As a reader, I want a checkpoint staged like a visual novel with the author asking, so that answering feels like a scene and not a test.

#### Acceptance Criteria

1. THE Checkpoint_Screen SHALL show a header with "Back to the page", "Checkpoint at page {p}" and "{title} · set by {name}" (or "{title}" for an automatic Checkpoint); the stakes text and Track with a gate when the book is in a race; the stage with the author portrait, the author name plate and the question in a dialog box; three answers marked A, B and C; and the foot "A miss costs no XP. It opens the page that holds the answer."
2. WHEN the User presses the right answer, THE Checkpoint_Screen SHALL mark the answer right, dim and disable the other answers, show the Checkpoint's explanation in the dialog, show "+30 XP. Your pages past the gate count again." with "Keep reading", and update the stakes text and Track.
3. WHEN the User presses "Keep reading", THE Navigator SHALL open the Reader_Screen at the User's position.
4. WHEN the User presses a wrong answer, THE Checkpoint_Screen SHALL mark the answer wrong and disable the answer, show "Not that. Page {q} has it. Read it again and come back to me." with q the page that holds the answer, and show the foot "No XP lost." with "Reread page {q}".
5. WHEN the User presses "Reread page {q}", THE Navigator SHALL open the Reader_Screen at the start of Canonical_Page q and reset the Checkpoint_Screen's answers and texts for the next visit.
6. WHEN the User passes a Checkpoint, THE Cread_App SHALL advance the "Pass one checkpoint" quest through the Repository_Layer.
7. WHERE the "Read quiz questions aloud" setting is on, THE Checkpoint_Screen SHALL speak the question when the screen opens.
8. WHILE the Spooky_Theme is active, THE Checkpoint_Screen SHALL drift the stage fog (40 s cycle), glow the answers on press, and on a wrong answer play the lightning flash (0.7 s) and the stage jolt (0.45 s) while the Motion_Policy is off.

### Requirement 44: Write a checkpoint (screen 25)

**User Story:** As a racer ahead of my friends, I want to write a question for them that is checked against the text, so that nobody is stopped by a trick.

#### Acceptance Criteria

1. THE Write_Screen SHALL show the passage row "Pages {a} to {b}" with "Both readers still have to pass them" and "Change", the Question field, the Right answer field, two wrong answer fields (the second labelled "Second wrong answer"), the verification line, the line "Asked by {author} to {readers}." with the author's portrait, and "Set the checkpoint at page {b}".
2. THE Write_Screen SHALL offer as passages ranges of up to 5 Canonical_Pages that the User has read and that every race reader behind the User has not reached.
3. WHEN the User presses "Change", THE Write_Screen SHALL move to the next passage and verify the question again.
4. THE Checkpoint_Engine SHALL verify a question as found when each word of 4 or more letters in the right answer appears in the passage's text and no wrong answer meets the same test, and SHALL report the Canonical_Page holding most of those words.
5. THE Mock_Backend SHALL return the Prototype's verification results for the three seeded passages of Crime and Punishment (pages 104 to 108: found on page 107; pages 100 to 103 and 109 to 112: not found).
6. WHEN verification finds the answer, THE Write_Screen SHALL show the seal-check icon with "Checked against the text. The answer is on page {q} and only one option matches it." and enable the set button.
7. IF verification does not find the answer, THEN THE Write_Screen SHALL show the x icon with "No answer on these pages. Change the question or the pages before it can be set.", label the button "Nothing to set yet" and disable the button.
8. WHEN the User presses "Set the checkpoint at page {b}", THE Repository_Layer SHALL save the Checkpoint for the race readers behind, and THE Races_Screen SHALL show "Checkpoint set at page {b}. {readers} meet it on their way. Their pages past it count once they answer." with the button "Write another".

### Requirement 45: Chapter done and book finished (screens 26 and 27)

**User Story:** As a reader, I want a session to end on what I read and earned, and a finished book to stamp my card, so that finishing feels like an achievement.

#### Acceptance Criteria

1. THE Chapter_Done_Screen SHALL show the Candle, "Chapter {n} done", the stats Pages today, Reading time (minutes of active reading today), Checkpoints passed in the chapter ("{a} of {b}") and XP earned today, the list of quests completed today with "Quest done", and the race line "{d} pages behind {name}" with "It was {d0}" when the book is in a race.
2. WHILE today's goal is met, THE Chapter_Done_Screen SHALL show the lit Candle at full height and "Your candle is lit again. {s} days." (spooky "{s} nights.").
3. WHILE today's goal is not met, THE Chapter_Done_Screen SHALL show "{k} pages left today" under the heading.
4. WHEN the User presses "Read chapter {n+1}", THE Navigator SHALL open the Reader_Screen at the start of the next chapter.
5. WHEN the User presses "Stop for today", THE Navigator SHALL open the Today_Screen.
6. THE Finished_Screen SHALL show "You finished it" and a finished Library_Card with the cover, title, author, "Borrowed {date}", the ruled lines "{P} pages in {d} days", "{a} of {b} checkpoints passed" and the race place when raced, and the big Stamp "Finished {date}".
7. WHEN finishing earns a Wax_Seal, THE Finished_Screen SHALL show the earned panel with the seal and its text (for example "New wax seal: Russian novels I").
8. WHEN the User presses "Share my card", THE Cread_App SHALL copy the share text to the clipboard and act as a Done_Control with "Card copied to share".
9. WHEN the User reaches the Finished_Screen of a book, THE Repository_Layer SHALL move the book to the Finished shelf with the finish date.
10. WHEN the User leaves a note from "Leave a note on the last page", THE Finished_Screen SHALL replace that link with "Your note is on the last page".

### Requirement 46: Word review (screen 28)

**User Story:** As a reader, I want saved words back the next day as quick cards, so that I keep the words I looked up.

#### Acceptance Criteria

1. THE Word_Scheduler SHALL make a newly saved word due on the day after the day of saving.
2. WHEN the User answers "Still learning", THE Word_Scheduler SHALL make the word due the next day.
3. WHEN the User answers "I know it", THE Word_Scheduler SHALL make the word due 7 days later.
4. THE Words_Screen SHALL review the words due today or earlier in one pass, showing "Card {i} of {n}", a progress bar at i / n, and a flash Library_Card with the word and "Tap to turn the card".
5. WHEN the User taps the card, THE Words_Screen SHALL toggle between the word and the definition, with the hint showing the part of speech while the definition shows.
6. WHEN the last card is answered, THE Words_Screen SHALL show "All {n} reviewed", "{k} word(s) come(s) back tomorrow. The rest in a week." (or "Every word is known. They come back in a week." when k is 0), "Done for today", and the buttons "Back to your card" (to the Profile_Screen) and "Review again".
7. THE Words_Screen SHALL list the saved words with "{book}, page {p}", opening the Reader_Screen at that page for the book the User has open and the Book_Screen for other books, and the head "{n} due today".
8. IF no word is due, THEN THE Words_Screen SHALL show "Nothing to review today." on the card, hide the answer buttons and show the saved-words list.

### Requirement 47: Races (screen 29)

**User Story:** As a reader, I want my races with standings, a way to set checkpoints and the weekly league, so that reading with friends has a scoreboard.

#### Acceptance Criteria

1. THE Races_Screen SHALL show the title "Races" with "Start a race", and for each running race a race well with cover, title, "{n} readers · ends {day}", the User's place chip, a Track with Checkpoint markers and pins, the standings (rank, avatar, name or "You", "p. {page}", and checkpoints passed over met, with a lock icon when the reader is held at a Checkpoint) and the rule "Pages count only after the checkpoint before them is passed."
2. WHILE a race the User started has invitations out and nobody has joined, THE Races_Screen SHALL show a row with the book's cover and title, "Invitations out to {names} · it starts when one joins" and a blue "Waiting" Stamp.
3. WHILE at least one race reader is behind the User, THE Races_Screen SHALL show the "Set a checkpoint" panel with "{N} readers are behind you. Ask them one question about pages {a} to {b}." (N written as a word, for example "Two") and "Write a question" (to the Write_Screen).
4. THE Races_Screen SHALL show "Finished races" with "{w} won of {n}" and one row per finished race opening the Race_End_Screen.
5. THE Races_Screen SHALL show the "Cloth League" block with the User's row and the rows directly above and below, and "See all 30 readers" (to the League_Screen).

### Requirement 48: Start a race (screen 30)

**User Story:** As a reader, I want to start a race on a book with chosen friends and an even start, so that slower readers have a fair chance.

#### Acceptance Criteria

1. THE New_Race_Screen SHALL show the Book pick row (cover, title, "{P} pages · {c} checkpoints", "Change"), the Readers chips of the User's friends plus "Invite by link", the Length options, the Rules toggles "Even start" and "Ghost pace" (both on by default) with the locked row "Checkpoints gate pages · Always on", and the send button.
2. THE New_Race_Screen SHALL offer the lengths "2 weeks" with "{⌈P / 14⌉} pages a day", "4 weeks" with "{⌈P / 28⌉} pages a day" (selected by default) and "No deadline" with "First to the last page".
3. WHEN the User toggles a reader chip, THE New_Race_Screen SHALL label the send button "Send {n} invitation(s)" for n chosen readers, or "Pick a reader first" when n is 0.
4. WHEN the User presses "Invite by link", THE Cread_App SHALL copy an invite link to the clipboard and act as a Done_Control with "Invite link copied".
5. WHEN the User presses "Change", THE Navigator SHALL open the Library_Screen, and a book then chosen with "Start a race" on its Book_Screen SHALL become the race's book.
6. WHEN the New_Race_Screen opens from the Friend_Screen, THE New_Race_Screen SHALL choose only that friend.
7. WHEN the User presses the send button with at least one reader chosen, THE Repository_Layer SHALL create the race with the chosen book, readers, length and rules, and THE Navigator SHALL open the Races_Screen.
8. IF no reader is chosen, THEN THE New_Race_Screen SHALL keep the User on the screen when the send button is pressed.

### Requirement 49: Race result and league (screens 31 and 32)

**User Story:** As a racer, I want a final result with a rematch and a weekly league with clear lines, so that I know where I stand and can go again.

#### Acceptance Criteria

1. THE Race_End_Screen SHALL show "Race over", the race well with cover, title, "{n} readers · ended {date}", the User's place chip and the final standings (finish date for readers who finished, page otherwise, and checkpoints), the stats (days first to last page, XP earned, checkpoints passed, questions the User set) and the earned Wax_Seal panel.
2. WHEN the User presses "Rematch", THE Navigator SHALL open the New_Race_Screen with the same book and readers chosen.
3. WHEN the User presses "Share", THE Cread_App SHALL copy the result text to the clipboard and act as a Done_Control with "Result copied".
4. THE League_Screen SHALL show the ladder Paper › Cloth › Leather › Gilt with the User's league in bold, and the lead "The week ends Monday at 09:00. XP comes from pages that count and checkpoints passed."
5. THE League_Screen SHALL rank the 30 readers of the User's league by weekly XP, with a crown in place of rank 1 and the User's row highlighted.
6. THE League_Screen SHALL show ranks 1 to 3, the ranks next to the User, the User's friends, and ranks 10, 11, 25 and 26, with a "···" row wherever ranks are skipped.
7. THE League_Screen SHALL draw the line "Top 10 move up to {next league}" with an up arrow after rank 10 and "Bottom 5 drop to {previous league}" with a down arrow after rank 25.

### Requirement 50: Club (screen 33)

**User Story:** As a club member, I want this week's target, where everyone is and the notes up to my page, so that we read one book together.

#### Acceptance Criteria

1. THE Club_Screen SHALL show the club name as a button with a caret (opening the Club_Sheet), the line "Club of {n} · reading {title}", and an avatar stack of members with "+{k}" labelled "The {n} members of {club}" (to the Members_Screen).
2. THE Club_Screen SHALL show the schedule well: cover, eyebrow "This week", the week's target (for example "Chapters 5 to 8"), "Due {day} · {k} of {n} readers on pace", a Track with one pin per member, the chapter ticks under the Track, and a nudge row for each member quiet for 3 or more days ("{name} has not read for {d} days" with "Send a nudge").
3. WHEN the User presses "Send a nudge", THE Repository_Layer SHALL send the nudge and the button SHALL show "Nudge sent" and become disabled.
4. THE Club_Screen SHALL show the "Margin notes" block headed "Up to your page", with the club notes the User may read (avatar, name linking to the Friend_Screen, "· ch. {c}, p. {p}", text, kudos button), the locked panel "{n} notes wait in chapter {c}" with "They open when you reach the page they were written on.", and "Leave a note at page {p}" (to the Note_Screen).
5. THE Club_Sheet SHALL show "Your clubs" with one row per club the User is in (the current one pressed), "Start a club" (to the New_Club_Screen), "Find clubs to join" (to the Find_Screen) and "Close".
6. WHEN the User picks another club in the Club_Sheet, THE Club_Screen SHALL show that club's name, line, cover, week and due line, and close the Club_Sheet.
7. WHILE the shown club has no Track data and no notes (the Prototype's clubs other than Night Shift), THE Club_Screen SHALL hide the Track, ticks, nudge row, notes block and avatar stack, and show the locked panel "No notes yet" with "Notes appear here as members write them, each locked to its page."
8. IF the User is in no club, THEN THE Club_Screen SHALL show "You are not in a club yet" with "Find clubs to join" and "Start a club".

### Requirement 51: Margin note (screen 34)

**User Story:** As a reader, I want to pin a note to the page I am on that opens only for readers who get there, so that I can share a thought without spoiling the book.

#### Acceptance Criteria

1. THE Note_Screen SHALL show the passage row "{title}, page {p}" with the sub-line (for example "Chapter 7 · where you are now"), the quoted line from that page, the "Your note" field with the lock hint "Readers see it when they reach page {p}, not before.", the "Who can read it" segmented control and "Leave the note".
2. WHEN the Note_Screen opens from the Club_Screen, THE Note_Screen SHALL offer the audiences {club name}, Friends and Only me; from the Contents_Screen of a raced book, Race readers, Friends and Only me; from the Finished_Screen, Friends, Only me and Everyone, with the lock hint "Readers see it when they finish the book.".
3. THE Note_Screen SHALL select the first audience by default.
4. IF the note text is empty after trimming, THEN THE Note_Screen SHALL disable "Leave the note".
5. WHEN the User presses "Leave the note", THE Repository_Layer SHALL save the note with its book, Canonical_Page, audience and text, and THE Navigator SHALL return to the screen that opened the Note_Screen, where the note SHALL show at the top of the notes ("You · ch. {c}, p. {p}" on the Club_Screen, "You · page {p}" on the Contents_Screen).
6. THE Mock_Backend SHALL show a note to a reader only when the reader is in the note's audience and the reader's Furthest_Page in that book is at or past the note's page (or, for a last-page note, the reader has finished the book).
7. FOR ALL notes, readers and positions, THE Mock_Backend SHALL count each note exactly once, either among the notes shown or among the notes waiting past the reader's page.

### Requirement 52: Club members (screen 35)

**User Story:** As a club member, I want to see who is in the club and where each is, with nudging, inviting and leaving in one place, so that running the club is simple.

#### Acceptance Criteria

1. THE Members_Screen SHALL show the club name as the heading, the lead "{N} readers on {title}. They meet on {day}s at the {place}.", and the "Members" block with "{k} of {n} on pace".
2. THE Members_Screen SHALL show one row per member with avatar, name and "Chapter {c} · {status}": friends open the Friend_Screen, the User's row opens the Profile_Screen, members who are not friends show "Add friend" as a Done_Control with "Request sent", and quiet or behind members show "Nudge" as a Done_Control with "Nudge sent".
3. THE Members_Screen SHALL show "The club" block: "Meets at" with the place and time, the toggle "Tell me about new notes", "Invite a reader" as a Done_Control with "Invite link copied", "Find other clubs" (to the Find_Screen) and "Leave the club" as a Confirm_Control with "Tap again to leave {club}" and "You have left {club}".
4. WHEN the User leaves the club, THE Repository_Layer SHALL remove the User from the club, and the club SHALL leave the Club_Sheet list.
5. THE Members_Screen SHALL show the footnote that the founder set the meeting place and that members are offered the place when two members arrange a swap.

### Requirement 53: Find readers and start a club (screens 36 and 37)

**User Story:** As a reader, I want friend suggestions, clubs to join and a way to start my own club, so that I can find people to read with.

#### Acceptance Criteria

1. THE Find_Screen SHALL show a Friends icon button (to the Friends_Screen), a reader search field, "Readers you may know" with rows offering "Add friend" as a Done_Control with "Request sent", "Copy my invite link" as a Done_Control with "Link copied", "Clubs open to join" with rows offering "Join" as a Done_Control with "Joined", and "Start a club" (to the New_Club_Screen).
2. WHEN the User types in the reader search, THE Find_Screen SHALL list the Mock_Backend's readers whose names contain the query, case-insensitive.
3. WHEN the User joins a club, THE Repository_Layer SHALL add the User to the club and the club SHALL appear in the Club_Sheet list.
4. THE New_Club_Screen SHALL show the Name field (maximum 24 characters), the Book pick row with "Change" (to the Library_Screen), the Pace options "A chapter a day" with "Done in {ch} days" and "Four chapters a week" with "Done in {⌈ch / 4⌉} weeks" (selected by default), the optional "Where you meet" field with its hint, the Readers chips, the toggle "Open to anyone" (off by default, with "Off, only readers you invite can join") and the start button.
5. WHEN the User toggles a reader chip, THE New_Club_Screen SHALL label the start button "Start the club with {n} reader(s)", or "Pick a reader first" when n is 0.
6. WHEN the User presses the start button with a name and at least one reader, THE Repository_Layer SHALL create the club, and THE Navigator SHALL open the Club_Screen showing the new club.
7. WHEN the new club has a meeting place, THE Mock_Backend SHALL add the place to the club places offered for Meet_Ups between the club's members.

### Requirement 54: Read-along (screen 38)

**User Story:** As a reader, I want to join a read-along where entries open on the dates in the book, so that I can read Dracula as it happened.

#### Acceptance Criteria

1. THE Read_Along_Screen SHALL show the event well with cover, eyebrow "Starts {date} · in {d} days", "Dracula by the calendar", the description and "Join the read-along".
2. WHEN the User presses "Join the read-along", THE Repository_Layer SHALL add the User to the read-along, and the button SHALL show "You are in. First entry on {date}" in the pressed and disabled look.
3. THE Read_Along_Screen SHALL show "First entries" with "{n} of your club joined" and one row per entry with a date chip, the entry title, the place and minutes, and a lock icon while the entry's date is after the Mock_Clock's date.

### Requirement 55: Friend profile (screen 39)

**User Story:** As a reader, I want a friend's card with what we share, so that I can race, nudge or browse their shelf from one place.

#### Acceptance Criteria

1. THE Friend_Screen SHALL show the friend who was pressed: the friend's reader Library_Card (avatar, name, "Reader no. {no}", "Member since {month year}", Stamps), "Start a race", "Send a nudge" (a Done_Control with "Nudge sent"), the stats, "Reading now" rows, the "Paper shelf" row and the "Wax seals" block with "{n} of 24", from the Seed_Data of `FRIENDS` in `app.js` for Irisftw, PixelPioneer and Marlow_reads.
2. WHEN the User presses a "Reading now" row, THE Navigator SHALL open the Races_Screen for a race book and the Club_Screen for a club book.
3. WHEN the User presses the "Paper shelf" row, THE Navigator SHALL open the Their_Shelf_Screen for the friend, or the Swap_Offer_Screen when the friend has an open request to the User.
4. THE Friend_Screen SHALL label the more button "More about {name}", which opens the Friend_Sheet.
5. THE Friend_Sheet SHALL show "Remove from friends" as a Confirm_Control with "Tap again to stop being friends" and "No longer friends. {name} is not told", "Report {name}" as a Done_Control with "Reported. A person reads every report", "Block {name}" as a Confirm_Control with "Tap again to block {name}" and "Blocked. Undo it in Settings, under Account", and "Close".
6. WHEN the User blocks a reader, THE Repository_Layer SHALL add the reader to the User's blocked readers, and THE Account_Screen SHALL list the reader.

### Requirement 56: Exchange (screen 40)

**User Story:** As a reader with paper books, I want my paper shelf, my swaps under way, the offers and my friends' shelves on one screen, so that swapping books is easy to follow.

#### Acceptance Criteria

1. THE Exchange_Screen SHALL show the heading "Exchange" (spooky "Bargains") with an add button labelled "Add a paper book" (to the Add_Paper_Screen), the lead line with its spooky wording, and "Your paper shelf" with "{o} open to swap", a Niche with an add slot and the User's Paper_Shelf Spines (open-to-swap dots), and the plate "On paper · {n}".
2. WHEN the User presses one of the User's own Spines, THE Cread_App SHALL open the Own_Book_Sheet for that book with the title, "{edition} · on your shelf since {month}" ("Your own copy" when no edition is known), the Condition segmented control (Good, Worn, Well loved), the "Open to swap" toggle, "Remove from my shelf" and "Done".
3. WHEN the User changes the condition or the Open to swap toggle, THE Repository_Layer SHALL save the change, and THE Exchange_Screen and the Library_Screen paper bookcase SHALL update the Spine's dot, the open count and the plate.
4. WHEN the User confirms "Remove from my shelf" (a Confirm_Control with "Tap again to take {title} off"), THE Repository_Layer SHALL remove the book, and THE Cread_App SHALL close the Own_Book_Sheet.
5. WHILE the User has an agreed Swap, THE Exchange_Screen SHALL show the "Under way" block with one row per Swap ("Swap no. {no} with {name}" and the Meet_Up state, to the Swap_Done_Screen); after both handovers the block head SHALL read "Done" and the row "Both books changed hands".
6. THE Exchange_Screen SHALL show the "Offers" block with "{n} of 3 requests out": each incoming request ("{name} asks for your {title}." with "Pick one of theirs or decline · {d} days left" and "Answer", to the Swap_Offer_Screen) and each of the User's open Swap_Requests ("{title}" with "Asked of {name} · {d} days left" and "Withdraw").
7. WHEN the User presses "Withdraw", THE Repository_Layer SHALL withdraw the Swap_Request, and THE Exchange_Screen SHALL remove the row and lower the count.
8. THE Exchange_Screen SHALL show the rule line "Three requests at a time. One frees up when it is answered, withdrawn or 7 days old."
9. THE Exchange_Screen SHALL show "Shelves to browse" with "Find readers" (to the Find_Screen) and one row per friend or club member with a Paper_Shelf ("{relation} · {n} on paper · {tag}"), opening the Their_Shelf_Screen or, for a member with an open request to the User, the Swap_Offer_Screen, and the privacy footnote "Only your friends and the members of your clubs see your paper shelf, and you theirs."

### Requirement 57: Adding paper books (screens 41 and 42)

**User Story:** As a reader, I want to put any book I own on my paper shelf, from the catalogue or typed in with a photo, so that every book I can swap is listed.

#### Acceptance Criteria

1. THE Add_Paper_Screen SHALL show a search field labelled "Title, author or ISBN" with a "Scan the barcode" button, the matching catalogue result with a check icon, the link "Not in the catalogue? Add it by hand" (to the Add_Own_Screen), the Condition segmented control (Good by default), the "Edition, if you know it" field, the "Open to swap" toggle (on by default), the ex libris bookplate with the User's name and reader number, the bookplate line with its spooky wording, and "Put it on my shelf".
2. WHEN the User types in the search field, THE Add_Paper_Screen SHALL show the Mock_Backend's best catalogue match for the title, author or ISBN.
3. WHEN the User presses "Scan the barcode", THE Device_Services SHALL open the camera barcode scanner for EAN-13 codes, and a scanned ISBN SHALL fill the search field and run the search.
4. IF camera permission is denied, THEN THE Add_Paper_Screen SHALL show "Camera access is off. Type the title or ISBN instead." under the search field.
5. WHEN the User presses "Put it on my shelf", THE Repository_Layer SHALL add the book with its condition, edition and open setting to the Paper_Shelf, and THE Navigator SHALL open the Exchange_Screen.
6. THE Add_Own_Screen SHALL show the lead line, the cover box "Add the cover", a live Spine preview, "Take a picture" and "Attach a picture", the Title field (maximum 60 characters), the Author field (maximum 40 characters), the Condition segmented control (Worn by default), the "Open to swap" toggle and "Put it on my shelf".
7. WHEN the User types a title, THE Add_Own_Screen SHALL show the title on the Spine preview, or "Title" when empty, fitted as in Requirement 14.
8. WHEN the User takes or attaches a picture, THE Cread_App SHALL crop the picture to 2 : 3 from the centre, scale the crop to 240 × 360 px as JPEG at quality 0.86, show the cropped picture in the cover box, and colour the Spine preview with the Spine_Colourist result for the uncropped picture the User took or picked (15.13), as `tint(ownSpine,coverColours(img))` does in the Prototype, and not for the 240 × 360 crop.
9. WHILE no picture is attached, THE Add_Own_Screen SHALL colour the Spine preview with cloth `#4f3f31` and title `#eadcbf`.
10. WHEN the User presses "Put it on my shelf" on the Add_Own_Screen, THE Repository_Layer SHALL add the book once, with its picture and Spine colours, and THE Navigator SHALL open the Exchange_Screen.

### Requirement 58: Their shelf and swap requests (screen 43)

**User Story:** As a reader, I want to browse a friend's paper shelf and ask for one book, so that I can get the books I want on paper.

#### Acceptance Criteria

1. THE Their_Shelf_Screen SHALL show "{name}'s shelf", the reader row with avatar, "{n} on paper · {swaps} swap(s) done · {relation}" and a "Friend" or "Club" Stamp, a Niche of that reader's paper Spines, and the plate "{name} · {n} on paper".
2. WHEN the User presses a Spine on the Their_Shelf_Screen, THE Their_Shelf_Screen SHALL mark the Spine pulled out (pressed) and show the book panel with cover, tag (for example "On your Up next"), full title, "{author} · {year}" and "{condition} · {edition}".
3. THE Their_Shelf_Screen SHALL open with the Spine of the book already asked of this reader pulled out, or the first Spine when none is asked.
4. THE Their_Shelf_Screen SHALL label the ask button "Ask for this book" when the User may ask; "Asked. {name} has {d} days to choose" (disabled) for the book already asked; "Ask for this one instead" when another book of this reader is asked; and "No requests left. Withdraw one first" (disabled) when the User has 3 open Swap_Requests and none to this reader.
5. WHEN the User presses "Ask for this one instead", THE Exchange_Rules SHALL replace the open Swap_Request to this reader with a request for the pulled-out book, with a new 7-day period.
6. THE Their_Shelf_Screen SHALL show three pips with "{n} of 3 requests out" (and ". None left" at 3), and the "In return" block with the covers of the User's open books, "{name} picks one of {k}" and the explanation line.
7. THE Exchange_Rules SHALL allow at most 3 open Swap_Requests from a member at a time.
8. THE Exchange_Rules SHALL allow at most 1 open Swap_Request from a member to any one other member.
9. THE Exchange_Rules SHALL lapse a Swap_Request 7 days after the request was made, on the Mock_Clock.
10. WHEN a Swap_Request is answered, withdrawn or lapsed, THE Exchange_Rules SHALL free its place in the member's 3 requests.
11. THE Exchange_Rules SHALL accept a Swap_Request only for a book marked open to swap on the Paper_Shelf of a friend or a member of a club the requester is in.
12. FOR ALL sequences of ask, withdraw, answer and clock steps, THE Exchange_Rules SHALL keep every member's open Swap_Requests at 3 or fewer, at 1 or fewer per other member, and each younger than 7 days.
13. WHEN a Swap_Request lapses, THE Mock_Backend SHALL add an inbox item for the requester ("{name} did not answer your request for {title} in 7 days." with "Your request place is free again").

### Requirement 59: An offer and an agreed swap (screens 44 and 45)

**User Story:** As a reader who was asked for a book, I want to pick one of theirs in return or decline, and then see the agreed slip and the handover steps, so that a swap is clear on both sides.

#### Acceptance Criteria

1. THE Swap_Offer_Screen SHALL show "An offer" (spooky "A bargain"), the request well ("{name} asks for", "Your {title}", "{condition} · {edition}" and the requester's message), "Pick one of theirs" (spooky "Name your price") with "{n} on paper", a Niche of the requester's paper Spines, the plate, the picked-book panel, "Agree to the swap" (spooky "Strike the bargain"), "Decline", and the fine print "A chat with {name} opens once you both agree. The offer lapses in {d} days."
2. WHEN the User presses a Spine on the Swap_Offer_Screen, THE Swap_Offer_Screen SHALL pull the Spine out and show the book's details in the picked-book panel.
3. WHEN the User presses "Agree to the swap", THE Exchange_Rules SHALL create a Swap of the asked book for the picked book, THE Exchange_Screen SHALL remove the incoming request row and show the Swap under way, and THE Navigator SHALL open the Swap_Done_Screen.
4. WHEN the User presses "Decline", THE Repository_Layer SHALL decline the request, the button SHALL act as a Done_Control with "Declined. {name} is told kindly", and "Agree to the swap" SHALL become disabled.
5. THE Swap_Done_Screen SHALL show "Swap agreed" (spooky "Bargain struck") and the exchange slip Library_Card: "EXCHANGE SLIP · NO. {no}", the two covers with "{title} from {owner}" and an arrows icon between the covers, the ruled lines (the date and "One book for one book"), two signatures and the big Stamp "Agreed" (spooky "Bound").
6. WHEN the Swap_Done_Screen first opens after agreeing while the Motion_Policy is off, THE Swap_Done_Screen SHALL draw the signatures stroke by stroke and then thump the Stamp.
7. THE Swap_Done_Screen SHALL show "Meet up" with "By {lapse date}" and the Meet_Up row: a date chip "?" with "No time or place yet" and "Tap to propose a time and place" before a Meet_Up is set, or the day chip, "{weekday}, {time} · {place}" and "Agreed in the chat. A reminder comes that morning" after.
8. WHEN the User presses the Meet_Up row before a Meet_Up is set, THE Navigator SHALL open the Swap_Chat_Screen and open the Meet_Sheet 300 ms later.
9. THE Swap_Done_Screen SHALL show "Message {name}" (to the Swap_Chat_Screen), the handover rows "{name} brings theirs." with "I have it" and "Your {title}" with "I gave it", and the seal panel "Wax seal: First exchange".
10. WHEN the User presses "I have it" or "I gave it", THE Repository_Layer SHALL record the handover, and the button SHALL show "In your hands" or "Handed over" and become disabled.
11. WHEN both handovers are recorded, THE Exchange_Rules SHALL move each book to the other member's Paper_Shelf with the received book closed to swaps, THE Swap_Done_Screen SHALL change the Stamp to "Exchanged" (spooky "Sealed") with the thump, press the First exchange Wax_Seal in moss and show "{received} is on your paper shelf, and {given} on theirs.", and THE Swap_Chat_Screen SHALL add "Both books have changed hands. This chat closes in a week."
12. IF a Swap has no handover recorded 7 days after the Swap was agreed, THEN THE Exchange_Rules SHALL lapse the Swap and leave both books with their owners.

### Requirement 60: Swap chat and meet-up (screen 46)

**User Story:** As a reader with an agreed swap, I want a chat only for fixing where and when, with safe places offered, so that I can hand over the book in public.

#### Acceptance Criteria

1. THE Exchange_Rules SHALL open a swap chat only between the two members of an agreed Swap.
2. THE Swap_Chat_Screen SHALL show the other member's name as the heading with an options button labelled "Swap options, report or block" (opening the Chat_Sheet), the pinned swap row ("Swap no. {no}", "{given} for {received}", to the Swap_Done_Screen), the day separator, the system line "This chat is for arranging the swap. Propose a time and place with the calendar button. It closes a week after the books change hands." (with its spooky wording), the messages with their times, and the composer.
3. THE Swap_Chat_Screen SHALL draw the User's messages as `.msg.mine` bubbles and the other member's as `.msg.theirs` bubbles, and a Meet_Up proposal as a card with the eyebrow "{who} proposed a meet-up", a date chip, "{weekday}, {time}", the place and, for a proposal to the User, "Agree" and "Another time".
4. THE Swap_Chat_Screen composer SHALL show a calendar button labelled "Propose a meet-up" (opening the Meet_Sheet), a message field labelled "Message to {name}" with the placeholder "Write a message" and a 240-character limit, and a send button labelled "Send".
5. WHEN the User sends a non-empty message, THE Swap_Chat_Screen SHALL add the message with the time, and THE Mock_Backend SHALL show a typing indicator for 1.5 s and then add the next of its replies ("See you then.", "I will wrap it up, the spine is fragile.", "Deal.", in turn).
6. WHEN the User presses "Agree" on a proposal, THE Swap_Chat_Screen SHALL replace the buttons with an "Agreed" Stamp and set the Meet_Up.
7. WHEN the User presses "Another time", THE Swap_Chat_Screen SHALL mark the proposal past, add the User's message "That time does not work for me. I will suggest another." and open the Meet_Sheet 400 ms later.
8. THE Meet_Sheet SHALL show "Propose a meet-up", the explanation line, the Day segmented control labelled "until {date}, when an unmet swap lapses" with the 4 days after today that end on the Swap's lapse date (Sat 17 to Tue 20 in Seed_Data, fewer when fewer days are left), the Time segmented control (11:00, 15:00, 18:30 and Other, which shows a time field), the Place list, "Another public place", the source footnote, "Send the proposal" and "Cancel".
9. THE Meet_Sheet SHALL select by default the weekday on which a club both members share meets (otherwise the first day offered) and 15:00.
10. THE Meet_Sheet SHALL list first the meeting places of the clubs both members are in, labelled "{street} · where {club} meets, a club you share", then the User's saved places, labelled "{street} · one of your places", with the previous choice or the first place selected.
11. WHEN the User presses "Another public place", THE Meet_Sheet SHALL show a search field labelled "Search for a public place", its results, and the toggle "Save to my places" ("Offered again next time", on by default).
12. THE Mock_Backend SHALL return only Public_Places from place searches, each with name, street and type (café, library, bookshop or museum), and "No public place by that name nearby." when none match.
13. WHEN the User picks a search result, THE Meet_Sheet SHALL add the place at the top of the Place list labelled "{street} · found by search" and select the place.
14. WHEN the User presses "Send the proposal", THE Swap_Chat_Screen SHALL add the User's proposal card with "Waiting for {name}", save a searched place to the User's places when "Save to my places" is on, and close the Meet_Sheet; THE Mock_Backend SHALL then agree after the 1.5 s typing indicator, replace the waiting line with an "Agreed" Stamp and reply "Works for me. See you there."
15. WHEN a Meet_Up is set, THE Swap_Chat_Screen SHALL mark every other open proposal past, add the system line "Meet-up set: {weekday} {day} {month}, {time}, {place}. You both get a reminder that morning.", and THE Swap_Done_Screen and Exchange_Screen SHALL show the Meet_Up.
16. THE Chat_Sheet SHALL show "Call off this swap" as a Confirm_Control with "Tap again to call off swap no. {no}" and "Swap called off. Both books stay where they are", "Report {name}" as a Done_Control with "Reported. A person reads every report", "Block {name}" as a Confirm_Control with "Tap again to block {name}" and "Blocked. The swap is called off", and "Close".
17. WHEN the User calls off the Swap or blocks the other member, THE Exchange_Rules SHALL end the Swap, leave both books with their owners and disable the composer.
18. WHEN 7 days have passed since both handovers, THE Swap_Chat_Screen SHALL disable the composer and show the system line that the chat is closed.
19. THE Cread_App SHALL take every meeting place from a club's meeting place, the User's saved places or a Public_Place search result, so that no screen asks for a home address.

### Requirement 61: Your card and friends (screens 47 and 48)

**User Story:** As a reader, I want my reader card with stamps, seals and finished spines, and my friends with their requests, so that my reading life is in one place.

#### Acceptance Criteria

1. THE Profile_Screen SHALL show "Your card" with Back and a Settings button, the User's reader Library_Card (face with a camera button labelled "Change your photo", name, reader number, member since, Stamps for the league and the streak), the stats Books finished, Pages read, Checkpoints passed (percentage) and Friends (to the Friends_Screen).
2. WHEN the User presses "Change your photo", THE Cread_App SHALL pick and crop a photo as in Requirement 22 and update every picture of the User.
3. THE Profile_Screen SHALL show "Wax seals" with "See all 24" (to the Seals_Screen) and eight seals (the pressed ones first, then unpressed), the "Finished" Niche of finished Spines with the plate "{n} books" and "See the whole shelf" (to the Shelf_Screen), and the rows "Words to review" with "{n} due today" and "Find readers" with "{n} suggestions".
4. THE Friends_Screen SHALL show "Requests" with the count and one row per request with "Decline" (a Done_Control with "Declined") and "Accept" (a Done_Control with "Friends"), and "Friends" with the count and one row per friend ("{streak or status} · reading {title}") opening the Friend_Screen.
5. WHEN the User accepts a request, THE Repository_Layer SHALL add the friend, and THE Friends_Screen, Profile_Screen and Exchange_Screen SHALL show the new friend.
6. THE Friends_Screen SHALL show a plus button labelled "Find readers" and the button "Find readers and clubs", both opening the Find_Screen.

### Requirement 62: Wax seals (screen 49)

**User Story:** As a reader, I want all 24 seals in their families with what each asks for, so that I know what to aim for.

#### Acceptance Criteria

1. THE Seals_Screen SHALL show the 24 seals of the Prototype in six families (Streak 4, Books 6, Races 5, Club and friends 4, Words and checkpoints 3, Exchange 2), each family headed "{pressed} of {total}".
2. THE Seals_Screen SHALL show the info panel with the selected seal's progress "{a}/{z}" (or "Pressed" when a ≥ z), name, rule text from the Prototype (for example "Read on thirty days running. A freeze counts as a day.") and a bar at min(100 %, a / z).
3. THE Seals_Screen SHALL select by default the next unpressed Streak seal.
4. WHEN the User presses a seal, THE Seals_Screen SHALL mark the seal selected and show the seal in the info panel, announced to screen readers.
5. THE Mock_Backend SHALL compute each seal's progress from the User's data (streak, finished books per drawer, races, notes opened by others, kudos given, words kept, checkpoints passed in a row, questions set and verified, swaps done, books sent on).

### Requirement 63: Settings (screen 50)

**User Story:** As a reader, I want goal, privacy, accessibility and notifications in one list, so that nothing is more than one level down.

#### Acceptance Criteria

1. THE Settings_Screen SHALL show the blocks Appearance (Spooky mode toggle with "Cobwebs, dust, a darker room and horror picks"), Reading (Daily goal, Reminder, Reading aids rows with their current values), Privacy (Show my page to friends; Friends can set checkpoints for me; Appear in the weekly league; Show my paper shelf with "To friends and club members, never to anyone else"), Exchange (Meet-up places with "{n} saved" or "None saved"), Accessibility (Reduce motion with "Stops the candle flicker, the spider and the dust"; Read quiz questions aloud; Larger buttons), Notifications (Nudges from friends; Checkpoints set for me; Kudos; Swaps and meet-ups with "Offers, answers, and the morning of a meet-up") and Account (Reader card, "Email, password and data" with the email, Log out).
2. THE Settings_Screen SHALL set the defaults of the Prototype: every Privacy toggle on; Reduce motion off; Read quiz questions aloud on; Larger buttons off; Kudos notifications off and the other notification toggles on.
3. WHEN the User changes a Privacy or Notification toggle, THE Repository_Layer SHALL save the setting.
4. WHEN the User changes an Appearance or Accessibility toggle, THE Local_Store SHALL save the setting and THE Cread_App SHALL apply the setting to every screen at once.
5. WHEN the User presses the Daily goal, Reminder or Reader card row, THE Navigator SHALL open the Goal_Screen, Reminder_Screen or Card_Screen in edit mode (Requirement 26).
6. WHEN the User presses "Log out", THE Cread_App SHALL clear the session in the Local_Store and open the Welcome_Screen, keeping the theme and reading aids.
7. WHILE "Show my paper shelf" is off, THE Mock_Backend SHALL hide the User's Paper_Shelf from other members and refuse Swap_Requests for the User's books.

### Requirement 64: Meet-up places (screen 51)

**User Story:** As a reader who swaps, I want to keep the public places I am happy to meet at, so that the swap chat offers them.

#### Acceptance Criteria

1. THE Places_Screen SHALL show the lead line, "Your places" with one row per saved place (map-pin icon, name, "{street} · saved {when}" and "Remove"), "From your clubs" with one row per club meeting place ("{street} · {club} meets here, {when}" and a blue "Club" Stamp), "Add a place" with a search field labelled "Search for a public place", and the footnote "Search only finds public places: cafés, libraries, bookshops and museums. Cread never asks for a home address."
2. IF the User has no saved places, THEN THE Places_Screen SHALL show "No places saved yet. Add one below, or save one when you propose a meet-up."
3. WHEN the User presses a search result, THE Repository_Layer SHALL save the place with "saved today" (once per place name), and THE Places_Screen SHALL clear the search field.
4. WHEN the User presses "Remove", THE Repository_Layer SHALL remove the place.
5. WHEN the saved places change, THE Settings_Screen row and the Meet_Sheet place list SHALL show the change.

### Requirement 65: Account (screen 52)

**User Story:** As a reader, I want to change my sign-in details, get a copy of my notes, manage blocked readers and delete my account with one more question, so that my account is in my hands.

#### Acceptance Criteria

1. THE Account_Screen SHALL show the Email field with "Confirmed", the New password field with show and hide and the placeholder "Leave empty to keep yours", "Save changes", the "Your data" block with "Export my notes and words" and the "Blocked readers" row, and "Delete my account".
2. WHEN the User presses "Save changes", THE Repository_Layer SHALL save the email and, when the field is not empty, the new password, and the button SHALL act as a Done_Control with "Saved".
3. IF the new password is not empty and has fewer than 8 characters, THEN THE Account_Screen SHALL show "The minimum is 8." in the `bad` style and disable "Save changes".
4. WHEN the User presses "Export my notes and words", THE Repository_Layer SHALL request the export, and the row SHALL act as a Done_Control with "A copy is on its way to your email".
5. THE Account_Screen SHALL show "None" in the Blocked readers row when nobody is blocked, and otherwise each blocked reader's name with "Unblock".
6. WHEN the User presses "Unblock", THE Repository_Layer SHALL unblock the reader and the row SHALL drop the name.
7. WHEN the User presses "Delete my account", THE Cread_App SHALL open the Delete_Sheet with "Delete your account?" (spooky "Burn the card?") and the text naming the User's shelf, streak length, number of Wax_Seals and notes, "Delete everything" and "Keep my account".
8. WHEN the User presses "Delete everything", THE Mock_Backend SHALL reset its data to Seed_Data, THE Local_Store SHALL clear every store, and THE Navigator SHALL open the Welcome_Screen.

### Requirement 66: Spooky ambience

**User Story:** As a reader in spooky mode, I want cobwebs, dust, fog and guttering light in the room, so that the library feels haunted after dark.

#### Acceptance Criteria

1. WHILE the Spooky_Theme is active, THE Spooky_Layer SHALL draw two layers on each screen: a webs layer behind the screen's content and a haunt layer in front of the content, both ignoring touches for the content and hidden from screen readers.
2. WHILE the Day_Theme is active, THE Cread_App SHALL draw no part of the Spooky_Layer.
3. THE Spooky_Layer SHALL draw on each screen one corner cobweb (left or right corner, 96 to 162 pt across; 80 to 106 pt on the Reader_Screen and Aids_Screen), a second cobweb in the other corner with probability 0.3 and a draped web along the top edge with probability 0.25 (neither on the Reader_Screen and Aids_Screen), built as `cornerWeb()` and `drape()` in `spooky.js`.
4. THE Spooky_Layer SHALL seed each screen's random choices with the seed `4201 + 97 × (screen number − 1)` and the generator `rng()` of `spooky.js`, so that a screen looks the same on every visit.
5. WHILE the Motion_Policy is off, THE Spooky_Layer SHALL sway the cobwebs (`websway` over about 8 s, `drapesway` over about 9 s), glint the dew in steps, gutter the corner light (5.5 s cycle), drift the dust band in 8 steps a second and slide the fog by one tile width as a transform.
6. THE Spooky_Layer SHALL draw the fog's near layer only, as the Prototype does on phones.
7. WHEN the User touches within 42 % of a cobweb's width of the cobweb, THE Spooky_Layer SHALL play the cobweb's tremble, at most once every 1.4 s per cobweb.
8. THE Spooky_Layer SHALL animate only the screen in focus, and SHALL pause every animation of screens that are not in focus or of an app in the background.
9. THE Spooky_Layer SHALL draw the vignette (`inset 0 0 120px 34px rgba(0,0,0,.66)`) over every Spooky_Theme screen.
10. WHILE the Spooky_Theme is active, WHEN a screen is shown, THE Spooky_Layer SHALL draw that screen's cobwebs as Skia paths once and reuse that drawing in every later frame while the screen stays shown, applying the sway of 66.5 and the tremble of 66.7 as transforms of the drawn webs, and the dew glint of 66.5 as the stepped opacity of the glinting dew drops, drawn once as a layer of their own.
11. WHILE the Spooky_Theme is active, THE Spooky_Layer SHALL draw the dust motes of 66.5 under the Prototype's fixed diagonal beam mask (`.dust` in `spooky.css`: `linear-gradient(118deg, transparent 14%, #000 32%, #000 50%, transparent 68%)` across the whole dust layer), applied as one Skia mask that stays still while the motes drift beneath it.
12. WHILE the Spooky_Theme is active, THE Spooky_Layer SHALL draw the floor fog from the baked floor fog image of 8.9, whose fade is in the image's alpha, with no runtime mask.

### Requirement 67: Spiders and occasional effects

**User Story:** As a reader in spooky mode, I want spiders that live in the room and react to my touch, appearing rarely, so that the effects surprise me without getting in the way.

#### Acceptance Criteria

1. THE Spooky_Layer SHALL draw the four spider kinds of `KINDS` in `spooky.js` (widow, orb, cellar, hatch) with their body, highlight, leg lengths, marks and eyes, legs stepping while a spider moves.
2. THE Spooky_Layer SHALL place spiders by screen as `WANTS` in `spooky.js`: Shelf_Screen a crawler and a sitter; Welcome_Screen a crawler; Today_Screen a sitter; Library_Screen a dangler and a crawler; Streak_Screen a dangler; Drawer_Screen a dangler; Checkpoint_Screen a crawler; Settings_Screen a sitter; Read_Along_Screen a sitter; Reader_Screen and Aids_Screen none; every other screen a dangler (probability 0.22), a crawler (0.24), a sitter (0.24) or none (0.30) by the screen's seeded roll.
3. THE Spooky_Layer SHALL move a dangler on its thread to a new drop between 16 pt and its maximum (60 to 140 pt) every 10 to 26 s, taking 2.6 to 5.2 s for each move.
4. WHEN the User touches within 78 pt of a dangler, THE Spooky_Layer SHALL reel the dangler up to 4 pt in 0.42 s and hold the dangler there for 2.8 s.
5. THE Spooky_Layer SHALL walk a crawler along a rounded path 13 pt inside the screen edge (corner radius 30 pt) in steps of 28 to 148 pt at 24 to 46 pt/s, pausing 4 to 13.5 s between steps and turning back with probability 0.14 per step.
6. WHEN the User touches within 62 pt of a crawler, THE Spooky_Layer SHALL run the crawler 150 to 240 pt along the path in 0.5 s.
7. THE Spooky_Layer SHALL sit a sitter in the screen's main cobweb.
8. WHEN the User touches within 84 pt of a sitter, THE Spooky_Layer SHALL bolt the sitter to the cobweb's corner in 0.28 s, tremble the cobweb, and after 2.6 to 5.2 s bring the sitter back over 1.8 s.
9. THE Rarity_Gate SHALL let an effect of a kind happen with the kind's probability p, and after the effect happens SHALL hold a quiet spell of a random length between the kind's minimum and maximum, during which no effect of that kind happens anywhere in the app.
10. FOR ALL sequences of requests and times, THE Rarity_Gate SHALL let no two effects of one kind happen less than the kind's minimum quiet spell apart.
11. WHEN the User touches a catalogue drawer, THE Spooky_Layer SHALL ask the Rarity_Gate for "spiders" (p 0.3, quiet 30 to 75 s) and on success pour 2 to 3 hatchlings out of the drawer (the Prototype's 3 to 5, scaled by 0.6 for phones and rounded up).
12. WHEN the User touches a Spine or Faceout, THE Spooky_Layer SHALL ask the Rarity_Gate for "dust" (p 0.3, quiet 9 to 24 s) and on success raise 3 dust puffs from the book's top edge, and on failure ask for "spiders" (p 0.06) and on success pour 2 hatchlings.
13. WHEN the whole shelf is laid out again after the first layout, THE Spooky_Layer SHALL ask the Rarity_Gate for "dust" (p 0.5) and on success raise dust from a random book.
14. THE Spooky_Layer SHALL scurry each hatchling 50 to 160 pt away over 0.9 to 1.8 s and fade the hatchling out, and fade each dust puff out over 1.1 to 1.9 s while the puff rises and grows.
15. THE Cread_App SHALL move the spiders, hatchlings and dust puffs of the Spooky_Layer and the nightfall bats of 4.10 with Reanimated transform and opacity animations that run on the UI thread, so that no animation frame of theirs causes a React render.
16. THE Spooky_Layer SHALL detect the touches that trigger 66.7, 67.4, 67.6 and 67.8 with React Native Gesture Handler, with every press still reaching and activating the control beneath the touch as it would with no Spooky_Layer drawn.

### Requirement 68: Spooky objects

**User Story:** As a reader in spooky mode, I want the room's objects themselves to change, so that the night theme reaches into every screen.

#### Acceptance Criteria

1. WHILE the Spooky_Theme is active, THE Goal_Ring SHALL become a moon whose lit part is the share of today's goal read, in blood colours with the `moonglow`, and SHALL show the "{read}/{goal}" count in a badge at its lower right.
2. WHILE the Spooky_Theme is active, THE Cread_App SHALL draw every toggle and switch as an eye: shut when off and open when on, with the pupil turned up to 3.2 pt toward the User's last touch point, looking at a random point every 5 to 14 s after 3.5 s without touch, and blinking at the end of each `blink` cycle.
3. WHILE the Spooky_Theme is active, THE Cread_App SHALL draw coal buttons and small coal buttons in the blood gradient (`#8f2018` to `#57110c`) with `#f5e8d5` text.
4. WHILE the Spooky_Theme is active, THE Niche SHALL draw the plaster wall with the pale oak plank of `spooky.css`, and every Ledge the oak board.
5. WHILE the Spooky_Theme is active, THE Cread_App SHALL end every short Niche that holds finished Spines with the bookend and the skull resting on a flat book, and SHALL end the Shelf_Screen's last plank the same way in Spines view when that plank has 134 pt or more of free width.
6. WHILE the Spooky_Theme is active, THE Candle SHALL use the spooky wax colours, release three smoke puffs every 4.2 s, and gutter the flame (0.18 s alternating) for 1.7 s after the User touches the Candle's box.
7. WHILE the Spooky_Theme is active, THE Cread_App SHALL draw progress bars as 11 pt glass tubes and race grooves as tubes filled with blood, each with the wet glint at the column's end.
8. WHEN a screen is first shown in the Spooky_Theme while the Motion_Policy is off, THE Cread_App SHALL run that screen's blood columns in from empty.

### Requirement 69: Liquid simulation

**User Story:** As a developer, I want the drip and wax simulation ported as plain TypeScript with its exact numbers, so that blood and wax behave as in the Prototype and can be tested without a renderer.

#### Acceptance Criteria

1. THE Liquid_Sim SHALL be a TypeScript module with no React Native or Skia import, ported from the SIM part of `liquid.js`.
2. THE Liquid_Sim SHALL use the Prototype's constants: the `BLOOD` configurations for button, small and bar; gravity 640 pt/s²; 8 wax runs, 8 foot lumps and a rim of 5.2 pt.
3. THE Liquid_Sim SHALL step each drip through the phases wait, swell, run, pinch, recoil and back to wait, releasing one drop at the end of pinch, as `stepDrip()` does.
4. FOR ALL seeds and step sequences, THE Liquid_Sim SHALL keep each drip's bead at or below its target bead, each run's length at or below its maximum during run, and remove each drop once the drop passes its fall distance or its radius falls below 0.25.
5. FOR ALL seeds, step sequences and candles of at least 20 × 20 pt, THE Liquid_Sim SHALL keep each wax run's length between 0 and its target, its target within the room left before the foot, its heat between 0 and 1 and never rising while hot, and at most 2 runs of full length at once.
6. FOR ALL seeds and step sequences, THE Liquid_Sim SHALL give the same state for the same seed and the same steps (deterministic), using the seeded generator `rng()` of `liquid.js`.
7. WHEN a frame's time step exceeds 0.034 s, THE Liquid_Sim SHALL split the step into equal steps of at most 0.034 s, with the total capped at 0.3 s.
8. WHEN the User presses a Liquid_Element, THE Liquid_Sim SHALL hurry its drips as `hurry()` does.
9. WHILE the Motion_Policy is on, THE Liquid_Sim SHALL hold every drip in the rest pose of `restDrips()` and step nothing.
10. THE Liquid_Sim SHALL mark each step function with the Reanimated `'worklet'` directive and keep its state in plain objects, so that the Liquid_Renderer runs the steps as worklets on the UI thread on state held in Reanimated shared values, with no React state update per step, and the Test_Suite runs the same functions without a renderer (69.1).

### Requirement 70: Liquid rendering and its costs

**User Story:** As a reader in spooky mode, I want buttons and bars that drip blood and candles that melt, drawn without draining my battery, so that the effect stays smooth on a phone.

#### Acceptance Criteria

1. THE Liquid_Renderer SHALL draw each Liquid_Element with `@shopify/react-native-skia` RuntimeEffect shaders ported from `BLOOD_FS` and `WAX_FS` in `liquid.js`, wrapped as `half4 main(vec2 xy){return liquid(xy/uScale);}`.
2. THE Liquid_Renderer SHALL draw blood buttons in `#9a2419` to `#59110c` with 3 to 4 drips (1 to 2 on small buttons) and blood bars in `#d8382b` to `#4a0605` with 1 drip and, with probability 0.32, a second drip 20 % to 75 % along the column.
3. THE Liquid_Renderer SHALL ease a bar's blood column toward its target width by `(target − width) × min(1, 1.5 × dt)` each step, and start the bar's drips only when the column is wider than 1.2 times the tube's height.
4. THE Liquid_Renderer SHALL draw Candles with the wax runs, foot lumps, pool and wick of `WAX_FS`, with the flame placed on the wick and the flicker `0.9 + 0.1 × sin(9.1 t) × sin(5.3 t)`.
5. THE Liquid_Renderer SHALL draw only while the Spooky_Theme is active, and SHALL draw only Liquid_Elements on the screen in focus and inside the visible area plus 60 pt.
6. WHILE a Liquid_Element is at rest (no drip moving and no drop falling), THE Liquid_Renderer SHALL keep the element's last picture and draw nothing new.
7. THE Liquid_Renderer SHALL shade only the rows from the element's top down to the lowest row a body, run or drop reaches.
8. THE Liquid_Renderer SHALL draw at a scale of min(2, max(1.5, device pixel ratio)) and at most one frame each 30 ms, and SHALL redraw bars and Candles at most every 50 ms.
9. WHEN the smoothed frame time stays above 44 ms for more than 40 drawn frames, THE Liquid_Renderer SHALL lower the drawing quality from 1 to 0.75, and then to 0.55, without raising the quality again in the session.
10. THE Liquid_Renderer SHALL measure each element again at most every 3 s and after layout changes.
11. IF a shader fails to compile or a Liquid_Element throws while drawing, THEN THE Liquid_Renderer SHALL show that element in its plain Spooky_Theme look and keep drawing the other elements.
12. THE Liquid_Renderer SHALL pass at most 6 drips and 6 drops per element to the shader.
13. THE Liquid_Renderer SHALL step the Liquid_Sim from a Reanimated frame callback on the UI thread and pass the drip, drop and wax values to the shader uniforms through shared values, so that drawing a frame causes no React render.
14. WHILE a Liquid_Element's screen is not in focus, the Cread_App is in the background, or the Liquid_Element sits in a list row that lies wholly outside the visible area, THE Liquid_Renderer SHALL run no frame callback for that Liquid_Element.
15. THE Liquid_Renderer SHALL mount a Skia canvas for a Liquid_Element only while the Liquid_Element lies inside the area of 70.5 (on the screen in focus, within the visible area plus 60 pt), with at most one canvas per Liquid_Element, and SHALL draw a Liquid_Element that has no mounted canvas in its plain Spooky_Theme look (70.11).
16. WHEN the User runs the frame-time check on their own physical iOS and Android devices, including the oldest or slowest Android device they own, with the Spooky_Theme active and the Motion_Policy off, THE Liquid_Renderer SHALL keep the median frame time, measured over 10 s, of the Seed_Data screen with the most Liquid_Elements at or below 33 ms.

### Requirement 71: Reduce motion

**User Story:** As a reader sensitive to motion, I want one switch, or my phone's setting, to stop everything that moves, so that the room stays calm.

#### Acceptance Criteria

1. THE Cread_App SHALL turn the Motion_Policy on when the in-app "Reduce motion" setting is on or the operating system's reduce-motion setting is on, and SHALL follow a change of either at once.
2. WHILE the Motion_Policy is on, THE Cread_App SHALL stop the Candle flicker in both themes, the shelf drop animation, the chat message and typing animations, the slip signature and Stamp animations, the theme transitions and every Spooky_Layer animation.
3. WHILE the Motion_Policy is on, THE Spooky_Layer SHALL hide danglers, crawlers and sitters, and SHALL start no hatchlings or dust puffs.
4. WHILE the Motion_Policy is on, THE Cread_App SHALL draw progress bars and blood columns at their final width without running in.
5. WHILE the Motion_Policy is on, THE Liquid_Renderer SHALL draw each Liquid_Element once in its rest pose.
6. THE Cread_App SHALL animate only transform and opacity in every animation outside the shaders of the Liquid_Renderer.

### Requirement 72: Screen reader support

**User Story:** As a blind or low-vision reader, I want every control named and every change announced, so that I can use Cread with VoiceOver or TalkBack.

#### Acceptance Criteria

1. THE Cread_App SHALL give each control the accessibility label of the matching Prototype element (`aria-label`, or the visible text where none is set), for example "Back", "Inbox, 3 new", "Show password", "Give kudos", "Close dictionary".
2. THE Cread_App SHALL give each control its role and state: buttons as buttons; toggles and switches as switches with their checked state; options, segments, reader chips, faces and Spines that can be picked as selected or not selected; tabs as tabs with the current tab selected; places in the Meet_Sheet as radio buttons.
3. THE Cread_App SHALL give each composite visual one label that states its content, as the Prototype's `role="img"` labels do: progress bars ("{n} percent read"), the Goal_Ring ("{read} of {goal} pages read today"), Tracks (each reader's position), calendars, pips, step bars ("Step {i} of 6") and the league ladder.
4. THE Cread_App SHALL label covers that carry `alt` text in the Prototype with that text, and SHALL hide from screen readers the images with empty `alt` and every decorative layer (webs, haunt, textures, Liquid_Renderer canvases).
5. WHEN the content of a Prototype `aria-live` region changes (goal hint, reminder preview, name check, shelf note, checkpoint dialog and foot, write verification, hunt message, seal info, chat messages, their-shelf panel, picked-book panel), THE Cread_App SHALL announce the new content to the screen reader.
6. THE Cread_App SHALL order screen-reader focus in the visual reading order of each screen, top to bottom and left to right.
7. WHEN a Confirm_Control becomes Armed, THE Cread_App SHALL announce the confirm text.

### Requirement 73: Text size and larger buttons

**User Story:** As a reader who needs bigger targets and text, I want larger buttons and the phone's text size respected, so that I can tap and read without strain.

#### Acceptance Criteria

1. WHILE "Larger buttons" is on, THE Cread_App SHALL draw buttons 60 pt high with 16 pt text, small buttons at least 50 pt high with 18 pt side padding, and icon buttons 50 × 50 pt on every screen.
2. THE Cread_App SHALL scale interface text with the operating system's text size up to the maximum multiplier set in the Theme_System tokens.
3. THE Reader_Screen SHALL size book text by the reading aids' text size (Requirement 42), independent of the operating system's text size.
4. WHEN interface text is scaled, THE Cread_App SHALL wrap the text inside its block with no text clipped or overlapping.

### Requirement 74: Repository layer

**User Story:** As a developer, I want every piece of server-shaped data behind typed repository interfaces, so that the real backend can replace the mocks without changing any screen.

#### Acceptance Criteria

1. THE Repository_Layer SHALL define typed interfaces for auth and account, profiles and reader cards, catalogue and book metadata, shelves and reading progress, streaks and freezes, quests and hunts, inbox, races and checkpoints, league, notes, saved words and dictionary, clubs and read-alongs, friends and feed (kudos and nudges), exchange (Paper_Shelves, Swap_Requests, Swaps and handovers), swap chat and Meet_Ups, places, seals, and privacy and notification settings.
2. THE Repository_Layer SHALL define every request and response with TypeScript domain types in one module that holds no React Native import, so that the backend spec can reuse the types.
3. THE Repository_Layer SHALL return every result as a Promise, and SHALL reject failures with a typed error that carries a code (for example `unavailable`, `not_found`, `conflict`, `limit_reached`, `invalid_input`).
4. THE Cread_App SHALL choose the Repository_Layer implementations in one registry at start-up, with the Mock_Backend as the only implementation in this feature.
5. THE Cread_App SHALL let screens and components reach the Repository_Layer only through the Query_Layer, and SHALL keep imports of Mock_Backend modules out of screens and components.
6. THE Query_Layer SHALL define every query key in one module.
7. WHEN a mutation succeeds, THE Query_Layer SHALL invalidate or update every query whose data the mutation changes, so that every screen showing the data shows the change without a restart.
8. WHILE a query for a section of a screen is loading, THE Cread_App SHALL show the screen's background, header and the section's frame with a placeholder in theme tokens.
9. IF a query fails, THEN THE Cread_App SHALL show the section's frame with the line "This did not load." and a "Try again" text link that refetches the query.

### Requirement 75: Cross-screen consistency

**User Story:** As a reader, I want a change made on one screen to show on every other screen at once, so that the app never contradicts itself.

#### Acceptance Criteria

1. WHEN the User changes the face or photo, THE Cread_App SHALL show the new face on every screen that shows the User.
2. WHEN the Paper_Shelf changes (add, remove, condition, open to swap, received after a Swap), THE Exchange_Screen, the Library_Screen paper bookcase and plate, the Their_Shelf_Screen "In return" block and the Friend_Screen paper row SHALL show the change.
3. WHEN a Swap_Request is made, withdrawn, answered or lapses, THE Exchange_Screen offers and count, the Their_Shelf_Screen ask button and pips and the Inbox_Screen SHALL show the change.
4. WHEN a Swap is agreed, a Meet_Up is set or a handover is recorded, THE Swap_Done_Screen, Swap_Chat_Screen, Exchange_Screen and Inbox_Screen SHALL show the change.
5. WHEN the User joins, starts or leaves a club, THE Club_Sheet list and the Club_Screen SHALL show the change.
6. WHEN the User reads, THE Today_Screen, Streak_Screen, Quests_Screen, Races_Screen, Book_Screen and Library_Screen SHALL show the new pages, streak, quest progress, race position and percentages.
7. WHEN the User blocks or unblocks a reader, THE Account_Screen and the screens listing that reader SHALL show the change.

### Requirement 76: Mock backend behaviour

**User Story:** As the product owner, I want the mocks to behave like a real service, with delays, rules and simulated replies, so that I can judge the screens as they will feel.

#### Acceptance Criteria

1. THE Mock_Backend SHALL delay each response by a random time within a configured range, 150 to 400 ms by default and 0 ms in the Test_Suite.
2. THE Mock_Backend SHALL reject a configured share of calls with the `unavailable` error, 0 by default, so that error states can be reviewed.
3. THE Mock_Backend SHALL read time only from the Mock_Clock.
4. THE Mock_Clock SHALL offer a pinned mode fixed at the Demo_Date (the default in development builds) and a live mode that follows the device clock (the default in production builds).
5. THE Mock_Backend SHALL keep its data in memory and persist the data to device storage through `expo-sqlite/kv-store` after each change, and SHALL load the persisted data on launch.
6. THE Mock_Backend SHALL enforce the Exchange_Rules, the note visibility rule of Requirement 51, the Checkpoint gating of Requirement 41, the Freeze purchase of Requirement 28 and the reader-name check of Requirement 22.
7. THE Mock_Backend SHALL accept log-in with the seeded account `corvid@mail.example` / `ravenquill9` and with any account created on the device, and SHALL reject other credentials.
8. THE Mock_Backend SHALL simulate the other member's side of a swap chat as Requirement 60 states.
9. THE Mock_Backend SHALL simulate Google and Apple sign-in, password reset, the emailed sign-in link, data export and account deletion by returning success after the delay.

### Requirement 77: Seed data

**User Story:** As the product owner, I want the mocks seeded with the Prototype's sample world, so that every screen can be compared with its Prototype screen.

#### Acceptance Criteria

1. THE Mock_Backend SHALL seed every account, new or existing, with the Prototype's sample history for the User (reading Crime and Punishment at page 112, The Green Mummy at page 160 and Pride and Prejudice at page 14; 5 finished books; the Up next lists; a 14-day streak with 2 Freezes; Cloth League 7th with 388 XP; 6 paper books; Night Shift membership) together with the onboarding answers the User gave.
2. THE Mock_Backend SHALL seed the Other_Readers, clubs, races, league, inbox items, feed items, notes, saved words, dictionary entries, Paper_Shelves, Swap_Requests, swap no. 0007, chat messages, venues, club places and saved places from the Prototype's markup and `app.js` tables.
3. WHEN the Mock_Clock is pinned to the Demo_Date, THE Cread_App SHALL show on each screen the values of the matching Prototype screen, except values derived by a rule of these requirements.
4. THE Mock_Backend SHALL define seed times relative to the Mock_Clock (for example "10 min ago", "ends Sunday"), so that relative times stay correct in live mode.
5. THE Mock_Backend SHALL offer a "year-on" seed in which the Finished shelf holds the 36 books of `CASE` in `app.js` with their finishing months, so that the Shelf_Screen's wrapped layout can be reviewed.
6. THE Mock_Backend SHALL take every Seed_Data value from one typed seed module with a comment naming the Prototype source of each table.

### Requirement 78: Local stores

**User Story:** As a reader, I want my room, reading aids and answers kept on my phone, so that the app opens as I left it, even offline.

#### Acceptance Criteria

1. THE Local_Store SHALL hold the session (signed in, onboarding finished), the onboarding answers (reader name, face colour or photo file, daily goal, reading comfort, room, reminder time or off, first book), the theme, the reading aids (typeface, size, spacing, paper, line focus, read aloud) and the accessibility settings (reduce motion, larger buttons, read quiz questions aloud).
2. THE Local_Store SHALL persist each store to device storage through `expo-sqlite/kv-store` with a schema version.
3. WHEN a persisted store has an older schema version, THE Local_Store SHALL migrate the store to the current version.
4. IF a persisted store cannot be read or parsed, THEN THE Local_Store SHALL start that store from its defaults and log the error.
5. THE Cread_App SHALL load every store before the first screen renders.
6. FOR ALL valid store states, saving and then loading a store SHALL give back an equal state (round trip).

### Requirement 79: Every value has a source

**User Story:** As the product owner, I want every number, date, default and suggestion on a screen traceable to its source, so that the app never shows a value nobody can explain.

#### Acceptance Criteria

1. THE Cread_App SHALL derive every count, date, page number, percentage, time, default and suggestion shown on a screen from the Local_Store, the Query_Layer, the Mock_Clock or a formula stated in these requirements.
2. THE Cread_App SHALL keep numeric and date literals out of screen copy, except fixed rules stated in the Prototype's copy (for example "Three requests at a time", "200 XP", "7 days").
3. WHERE a suggested value is shown (a meet-up place, a passage, a default reader in a race), THE Cread_App SHALL label the suggestion with its source as the Prototype does (for example "where Night Shift meets, a club you share", "one of your places", "found by search").

### Requirement 80: Device services

**User Story:** As a reader, I want the camera, photos, clipboard and speech to work where the screens show them, so that the mocked features feel real.

#### Acceptance Criteria

1. THE Device_Services SHALL use `expo-image-picker` for the face photo, the profile photo and the own-book cover (camera and library), `expo-image-manipulator` for the crops, `expo-file-system` to keep the files, `expo-camera` for barcode scanning, `expo-clipboard` for copied links and texts, and `expo-speech` for hearing words, read aloud and reading quiz questions aloud.
2. WHEN a Device_Services action needs a permission, THE Cread_App SHALL ask for the permission at the moment of the action.
3. IF the User denies a permission, THEN THE Cread_App SHALL show one line under the control explaining that access is off and offer the remaining way to go on (library instead of camera, typing instead of scanning).
4. WHERE local notifications are enabled in the build, THE Device_Services SHALL use `expo-notifications` for the daily reminder of Requirement 24.
5. WHEN the User copies a link (invite by link, invite a reader, copy my invite link), THE Mock_Backend SHALL create a link in the form `cread://invite/{code}` and THE Device_Services SHALL put the link on the clipboard.

### Requirement 81: Test infrastructure

**User Story:** As a developer, I want a fast single-run test setup with property testing, so that logic and screens are checked on every change.

#### Acceptance Criteria

1. THE Test_Suite SHALL run with the `jest-expo` preset, React Native Testing Library and fast-check, through one package script that runs once and exits (no watch mode).
2. THE Test_Suite SHALL run every property test with at least 100 generated cases.
3. THE Test_Suite SHALL run against the Mock_Backend with 0 ms latency, the pinned Mock_Clock and in-memory storage.
4. THE Test_Suite SHALL mock Skia, the camera, the image picker, speech and the clipboard at the module boundary.
5. WHEN the Test_Suite runs, THE Test_Suite SHALL finish with every test passing before a task is marked done.

### Requirement 82: Property tests for the logic

**User Story:** As a developer, I want the rules and algorithms checked by properties over many inputs, so that edge cases are found before the user finds them.

#### Acceptance Criteria

1. THE Test_Suite SHALL test the Spine_Colourist properties of Requirement 15 (contrast or bound reached, determinism, hue kept during adjustment, fallback on single-colour images) on generated images.
2. THE Test_Suite SHALL test the Pagination_Engine properties of Requirement 36 (Screen_Pages join back to the text, each character on one Canonical_Page, Canonical_Page count equals the metadata count, position kept after re-pagination) on generated texts and reading aid settings.
3. THE Test_Suite SHALL test the Text_Pipeline round trip of Requirement 35.
4. THE Test_Suite SHALL test the Streak_Engine on generated reading histories and Freeze actions: the current streak equals the length of the run of Lit_Days and frozen days ending today (when today is lit) or yesterday; a missed day can be frozen only until midnight of the following day; the longest streak never falls; and spending a Freeze lowers the store by exactly one.
5. THE Test_Suite SHALL test the Exchange_Rules invariant of Requirement 58 on generated sequences of ask, withdraw, answer and clock steps.
6. THE Test_Suite SHALL test the Checkpoint_Engine placement and question properties of Requirement 41.
7. THE Test_Suite SHALL test the Liquid_Sim properties of Requirement 69 on generated seeds and step sequences.
8. THE Test_Suite SHALL test the Copy_Table: for every entry and theme, the lookup returns the spooky wording in the Spooky_Theme when one exists and the day wording otherwise, and both wordings fill the same placeholders.
9. THE Test_Suite SHALL test the Shelf_Layout property of Requirement 32 and the Rarity_Gate property of Requirement 67.
10. THE Test_Suite SHALL test the note visibility count of Requirement 51, the search split of Requirement 39, the Word_Scheduler rules of Requirement 46 and the Local_Store round trip of Requirement 78.

### Requirement 83: Screen and navigation tests

**User Story:** As a developer, I want every screen rendered in both themes and every flow-map link exercised, so that a broken screen or a wrong link is caught by the tests.

#### Acceptance Criteria

1. THE Test_Suite SHALL render each of the 52 screens in the Day_Theme and the Spooky_Theme with Seed_Data and check that the render completes with no error.
2. THE Test_Suite SHALL hold a table of every Flow_Map control with a target screen or sheet, and for each row SHALL press the control and check that the listed screen or sheet opens, testing Back controls on screens opened with no previous screen (Requirement 16).
3. THE Test_Suite SHALL check that each Done_Control shows its confirmation text and becomes disabled, and that each Confirm_Control asks for a second tap.
4. THE Test_Suite SHALL check the form rules of the Sign_Up_Screen, Card_Screen, Account_Screen and New_Race_Screen send button.
5. THE Test_Suite SHALL check that the Chapter_Done_Screen opens at the end of a chapter and the Finished_Screen at the end of a Bundled_Book.
6. THE Test_Suite SHALL run a contract test suite against each Repository_Layer interface, written so that the same suite can later run against the backend implementation.

### Requirement 84: Screen gallery for manual review

**User Story:** As the product owner reviewing fidelity by eye, I want to open any screen in either theme straight away, so that I can compare each one with its Prototype screen.

#### Acceptance Criteria

1. WHERE the build is a development build, THE Screen_Gallery SHALL list the 52 screens by number and name, in the Prototype's groups (Getting started, Today, Library, Reading, Races, Club, Exchange, You).
2. WHEN the User picks a screen and a theme in the Screen_Gallery, THE Cread_App SHALL open that screen in that theme with the Seed_Data state the Prototype shows.
3. THE Screen_Gallery SHALL offer switches for the Mock_Clock mode, the "year-on" seed, the Mock_Backend failure share and resetting the Mock_Backend to Seed_Data.
4. WHERE the build is a production build, THE Cread_App SHALL leave the Screen_Gallery route out.

### Requirement 85: Web build

**User Story:** As a developer, I want the app to run in a browser for quick checks, so that I can test flows without a phone.

#### Acceptance Criteria

1. WHEN the Cread_App runs on web, THE Cread_App SHALL open every screen and follow every Flow_Map link.
2. WHERE the Cread_App runs on web and a native-only feature is missing (Skia shaders, camera, speech), THE Cread_App SHALL show the plain look or hide the control, with no crash.
