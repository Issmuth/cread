---
inclusion: always
---

# Cread: Clean Code and 1:1 Design Fidelity

Cread is an Expo / React Native port of a finished web prototype. The prototype defines how everything looks, reads and moves; the app reproduces it exactly in two modes, **day** and **spooky** (night). When this document and the prototype disagree, the prototype wins.

## 1. Source of Truth

The prototype lives in the `design/` workspace root (`../design/` relative to this app). It is **read-only**: never edit it unless the user explicitly asks. A hook asks for confirmation before any write there.

Before creating or changing a component, screen or engine module, open the matching reference file and copy values from it. Do not work from memory or from this summary when the source is available.

| File | Defines |
| :--- | :--- |
| `design/index.html` | 35 screens in 7 groups (`g-start`, `g-today`, `g-library`, `g-reading`, `g-races`, `g-club`, `g-you`), DOM structure, all copy, `data-spooky` strings, `aria-*` attributes |
| `design/app.css` | Day and spooky tokens, primitives, spine bindings, layout |
| `design/app.js` | State, catalogs (`BOOKS`, `CASE`), `deal`, `plate`, `fitTitles`, `bindSpine`, dictionary, flows |
| `design/liquid.js` | Blood and candle-wax simulation (`stepDrip`, `stepDrops`, `stepWax`), shaders (`BLOOD_FS`, `WAX_FS`), frame budget |
| `design/spooky.css` | Spooky animations, fog, dust, eye switches |
| `design/spooky.js` | Procedural SVG: `cornerWeb`, `drape`, `spider`, `moon`, `SKULL`, `BOOKEND`; `spookyDress` |
| `design/flows.md`, `design/img/` | User flows and image assets |

### Anti-drift rules

1. **No generic mobile UI.** Never replace Cread's tactile primitives (`.well`, `.press`, `.btn-cream`, `.btn-coal`, `.libcard`, `.seal`, `.groove`, `.tabs`) with native iOS/Material switches, progress bars, cards or tab bars.
2. **No hardcoded colors or fonts.** Every color, border, shadow, gradient and font family resolves through the theme token map (`day` / `spooky`) in `src/theme/`. Shader source strings are the only exception.
3. **Full copy and dual-mode parity.** Keep every `data-spooky` replacement (`Today` → `Tonight`, `Finished` → `Laid to rest`, `14 days` → `14 nights`, ...) and every `.only-day` / `.only-night` branch from `index.html`. Copy lives in `src/copy/`.
4. **No approximated math or shaders.** Port the exact arithmetic and constants of `deal`, `plate`, `fitTitles`, the liquid steps and shaders, and the `spooky.js` path builders. Never substitute a simplified version.
5. **Do not invent.** If a value, class or behavior is not in the prototype, ask instead of guessing.

## 2. Engineering Standards

### 2.1 Project layout

- `src/app/`: Expo Router files only. Each route is a one-line file rendering a component from `src/screens/`; nothing imports from `src/app/`.
- `src/screens/`, `src/components/` (`controls/`, `shelf/`, `sheets/`): UI.
- `src/engines/`, `src/domain/`: pure TypeScript with **no React, React Native or DOM imports**. All layout math, PRNG (`rng(seed)`), liquid sim steps and SVG path builders live here so they are deterministic and unit/property-testable (Jest + `fast-check`).
- `src/theme/` tokens, `src/copy/` copy table, `src/state/` Zustand store, `src/query/` TanStack Query hooks and keys, `src/data/` repositories and mock backend, `src/device/` native services.
- Screens never import mocks; they read data through the Query layer.

### 2.2 TypeScript

- `strict: true`. Never use `any`, `@ts-ignore` or untyped route params.
- Give every domain model an explicit type, for example:
  - `BookMeta` (`key`, `t`, `a`, `w`, `h`, `b`, `lab`, `foil`, `orn`, `x`)
  - `ShelfRow` (`stand: BookMeta[]`, `pile: BookMeta[]`, `lean: boolean`, `free: number`)
  - `DripState`, `DropState`, `WaxRunState`, `WaxSimState`
  - `SpiderKind = 'widow' | 'orb' | 'cellar' | 'hatch'`, `ActorBehavior = 'dangler' | 'crawler' | 'sitter'`

### 2.3 Components

- One responsibility per component, under ~180 lines. Extract hooks (`useLiquidSim`, `useSpiderActor`, `useReadAloud`) and sub-components when a file mixes layout and complex state.
- Wrap static vector trees in `React.memo`: `<Spine />`, `<WaxSeal />`, `<CornerWeb />`, `<SpiderSvg />`.
- Every screen uses `<CreadScreen>`, which reproduces `.phone` / `.screen`, layered bottom to top:
  1. Paper background (`--paper` plus procedural grain; dark vignette in spooky mode).
  2. `<WebsLayer />` behind content (`zIndex: 0`, `pointerEvents="none"`).
  3. Scroll content. Tab screens: `paddingTop: 58`, `paddingHorizontal: 20`, `paddingBottom: 112`. Onboarding `.ob`: `54 / 24 / 26` (top / sides / bottom). `.reader`: `0`.
  4. `<HauntLayer />` (fog, dust beam, spiders) in front of content (`zIndex: 9`, `pointerEvents="none"`). On `#reader` and `#aids` only the single quiet corner web shows.
  5. Floating `<TabBar />`: `left: 12`, `right: 12`, `bottom: 14`, `height: 66`, `borderRadius: 28`, `borderWidth: 5`.

### 2.4 Performance

- Run Skia frame callbacks, Reanimated loops and spider ticks only while the screen is focused (`useIsFocused()`) and visible. This replaces the prototype's `IntersectionObserver` / `.live` gating.
- No React render per frame: animation state stays in shared values and worklets. Liquid sim functions are plain functions with a `'worklet'` directive so Jest can call them directly.
- Liquid rendering follows `liquid.js` on phones (`LITE`):
  - Redraw each item at most every `50ms` (desktop value is `33ms`).
  - Shade only down to `reach(it, foot, under)`.
  - Skip redraws while `atRest(it)`: no drops, and every drip phase is `'wait'`, `'rest'` or `'posed'`.
  - Global `quality` starts at `1` and only steps down (`0.75`, then `0.55`) after more than 40 consecutive slow frames (smoothed frame time above `44ms`).
- Skia `RuntimeEffect` shaders compile on native only; web falls back to the plain CSS look.

### 2.5 Accessibility and reduced motion

- `isCalm` is true when the in-app **Reduce motion** setting (`data-calm`, screen 35) or `AccessibilityInfo.isReduceMotionEnabled()` is on. When calm: no candle flicker, no autonomous spiders (`.dangle`, `.crawl`, `.sit`), no dust/fog drift, no nightfall bat veil, and blood drips render once in their static `restDrips()` pose.
- Minimum `44x44dp` touch targets (use `hitSlop`), including `.ghost` note buttons, `.w` vocabulary words and `.ledge a` brass plates.
- Mirror the prototype's `aria-*` with `accessibilityRole`, `accessibilityLabel` and `accessibilityState` (`checked`, `selected`, `disabled`, `expanded`).

### 2.6 Before declaring a task done

Run `npx tsc --noEmit`, `npx expo lint` and `npm test`. Fix failures you caused.

## 3. Design Tokens and Primitives

### 3.1 Colors (`app.css`)

| Token | Day | Spooky |
| :--- | :--- | :--- |
| `--paper` / `--paper-hi` | `#d8c8b2` / `#e6d9c4` | `#2b2726` / `#3b3533` |
| `--ink` / `--ink-2` | `#2b2824` / `#50473d` | `#e6decd` / `#aba192` |
| `--coal` / `--coal-rim` / `--coal-deep` | `#33302b` / `#3d3a34` / `#1f1d1a` | `#1b1817` / `#3f3734` / `#0c0b0a` |
| `--well` / `--pit` / `--well-2` | `#2e2b27` / `#262320` / `#2a2723` | `#161413` / `#0d0c0b` / `#110f0e` |
| `--cream` / `--cream-2` | `#eadfca` / `#b9ac96` | `#e6decd` / `#a79d8e` |
| `--ember` / `--ember-ink` | `#e2702f` / `#a13d0e` | `#e8742f` / `#f09252` |
| `--gold` / `--ok` / `--bad` | `#d9b46a` / `#8fb476` / `#d9705a` | `#cfb36c` / `#9cc383` / `#e08a76` |

### 3.2 Typography

- `--display`: `Orbitron` by day, `Cinzel` in spooky mode. `.wordmark`: `Orbitron 800 44px` by day, `Cinzel Decorative 900 50px` in spooky mode.
- `--ui`: `Montserrat` 500 (default), 600, 700.
- `--book`: `Literata` 400/600; Reading Aids can switch to `Atkinson Hyperlegible` or `Lexend`.
- `--typed`: `Courier New` / monospace, used by `.libcard`, `.stamp`, `.exlibris`.
- Cinzel sets narrower than Orbitron, so spooky mode bumps sizes:

| Selector | Day → Spooky |
| :--- | :--- |
| `.title` | `24px` → `27px` |
| `.ob h2` | `24px` → `25px` |
| `.block-head h3`, `.nav2 h2` | `19px` / `18px` → `20px` |
| `.hero-txt h2`, `.bk-top h2` | `18px` / `19px` → `19.5px` |
| `.btn` | `14.5px` → `15.5px` |
| `.tab` | `13.5px` → `14.5px` |
| `.stat b` | `22px` → `24px` |

### 3.3 Primitives

- **`.well`**: bg `well`, `borderWidth: 6`, border `coalRim`, `borderRadius: 30`, `padding: 14`, inner top shadow `rgba(0,0,0,0.6)`, outer bottom highlight.
- **`.press`**: `borderRadius: 22`, padding `6 / 14`, bg `rgba(74,52,28,0.09)` by day and `rgba(0,0,0,0.24)` in spooky mode, recessed inner shadow.
- **`.btn`**: `minHeight: 52`, `borderRadius: 16`, `paddingHorizontal: 20`, `gap: 10`, 3px bottom lip (`#8d7e66` cream, `#191715` day coal, `#2b0806` spooky coal), `translateY: 3` on press.
  - Spooky `.btn-coal` / `.btn-sm.coal` draw their face and dripping lower edge with `<SkiaBloodButton />` (`#9a2419` → `#59110c`). The CSS / web fallback gradient is `#8f2018` → `#57110c`. Blood bars and `.groove` use `#d8382b` → `#4a0605`.
- **`.libcard`**: bg `#efe2c8`, text `#2a2118`, `borderRadius: 8`, padding `14 16 16`, `1.5px #b5452c` rule under `.lc-head`, `.ruled` blue lines every `28px` (`rgba(60,90,130,0.28)`), rotated `.stamp` badges (`-3deg` `#9c3a26`, `2deg` `#2c4a73`, `.big` `-7deg`). Spooky mode dims with `sepia(0.3) brightness(0.86)`.
- **Switches (`.tog`, `.switch`, `.spook`)**:
  - Day: recessed pill track (`44x26` or `40x24`), `#f4e9d5` thumb sliding `18px` / `16px`, `--ember` when checked.
  - Spooky: unchecked thumb is a closed eyelid (`linear-gradient(#56443e, #2c211e 52%, #0d0807 54%, #3d2e2a 58%)`); checked thumb is an open bloodshot eye whose iris follows the last touch (`--ex`, `--ey` via `lookAt(x, y)`). After `3.5s` idle it glances on its own every `1.6–4.4s` and blinks every `7s`.

## 4. Subsystem Contracts

### 4.1 Bookshelf (`app.js`, `app.css`, `spooky.js`)

- **Catalogs:** keep all 47 `BOOKS` entries and all 36 `CASE` (finished) entries.
- **Bindings:** `bindSpine` tints every spine from `BOOKS[key].c`, then adds `b-<B.b>` and `o-<B.orn>` classes. Spines in the reading-room arches get colors only, no binding. There are seven looks:
  1. *Default cloth* (no `b`): cover-derived cloth with cylindrical shading (`--curve`), head/tail bands, gilt rules, dark gilt-edged vertical label.
  2. `b-hubs`: 4 raised leather hubs, 2 ornaments, full-width dyed label (`--lab`) with double gilt rules.
  3. `b-calf`: head and tail hubs, extra-tall dyed label for long titles.
  4. `b-gilt`: title stamped into the cloth in uppercase `--foil`, top ornament, double rules.
  5. `b-pb`: flat paperback (`borderRadius: 1.5`), vertical read creases, round top emblem, pale middle band (`#efe4cb`).
  6. `b-lat`: diagonal gilt lattice (`--sp-lat`) at head and tail, triple-framed title label.
  7. `b-twin`: two dyed labels, `--lab` for the title and `--lab2` (`color-mix(--lab 62%, #000)`) near the foot with an ornament.
- **`fitTitles()`:** from the label's starting size (`9.5px`, `9px` or `8.5px` by binding), shrink by `0.5px` while the title overflows its label, stopping at `7.5px`. Re-run after fonts load and on mode change.
- **`deal()`:** `W = (containerWidth || 353) - 40`.
  - `covers` view: 3 `<Faceout />` books per plank.
  - `spines` view, row `r`, `left` = books remaining:
    - `pile = r % 3 === 1 && left > 6` reserves `164px`; `lean = r % 3 === 2 && left > 3` reserves `24px`.
    - Stand books while `book.w + 3 <= room`, subtracting `book.w + 3` each time.
    - A pile then takes the next 3 books, laid flat with `marginLeft: [0, 6, 2]`.
    - The last standing book tilts (`.lean`, `-8deg`) only if `lean` and the row stands more than 2 books.
    - `free` = remaining `room`.
  - Brass plate text comes from `plate(rowBooks)`: `MMM YYYY` range for **Newest**, 3-letter author range `AAA – ZZZ` for **Author**, initial-letter range `A – Z` for **Title**.
  - Spooky mode (`spookyDress`): if the last plank is in `spines` view, has `free >= 134` and no skull yet, straighten any leaning spine and add `<Bookend />` and `<Skull />`.

### 4.2 Reading (`index.html` screens 18–26)

- **Reader (`#reader`):**
  - Dotted-underline words (`garret`, `lodged`, `attendance`, `scowl`) open the `#dict` bottom sheet: `pos`, `def`, an `On this page:` explanation, and a `Save word for review` toggle.
  - The margin `.ghost` avatar toggles the inline `.gnote` card. In spooky mode it animates with `inkbleed` (blur to sharp).
  - The bottom `.pace` bar (`4px`) shows the user at `26%` and pins for 3 racers at `7%`, `16%`, `37%`.
- **Reading Aids (`#aids`):** a live preview reflects:
  - font `--rf` (`Literata`, `Atkinson Hyperlegible`, `Lexend`) and size `--rs` (`15pt`–`26pt`);
  - spacing presets `tight` / `normal` / `wide`, which set `--rl`, `--rk`, `--rw`, `--rp`, `--ri`;
  - paper theme `parchment` / `night` / `contrast`;
  - a 3-line `--focus` veil with a left `--ember` bar;
  - word-by-word **Read aloud** highlight (`300ms` interval, or `expo-speech` boundary events).
- **Checkpoint séance (`#checkpoint`):**
  - Grooved race track: gate diamond at `50%`, user pin at `40%`, `PixelPioneer` at `60%`.
  - Kafka portrait (`img/kafka.png`) above an octagon-clipped gold `.plate` and a parchment `.dialog`. In spooky mode Kafka is a masked, grayscale, floating apparition (`mixBlendMode: 'screen'`).
  - Right answer (`B: An apple`): `+30 XP`, `#cpMe` and `#cpFill` advance to `68%`; in spooky mode the apparition fades to rest (`.atrest`).
  - Wrong answer (`A` or `C`): that option disables and `Reread page 36` shows, with no XP penalty; in spooky mode a lightning flash and horizontal stage jolt play (`.struck`).

## 5. Version Control, Spec Branching & Post-Task Git Workflow

### 5.1 Repository Hygiene & Hackathon Requirements
1. **Always Track `.kiro/` in Git:** Never add `.kiro/steering/`, `.kiro/specs/`, `.kiro/hooks/`, `.kiro/skills/`, or `.kiro/powers/` to `.gitignore`. Hackathon judges inspect `.kiro/` commit history to verify spec-driven development, steering usage, and automated hooks.
2. **Never Mutate `web-prototype/`:** The `web-prototype/` directory must remain clean (`git diff web-prototype/` must always be empty).
3. **Never Commit Secrets or Temp Artifacts:** Keep `.env*`, signing keys (`*.jks`, `*.p8`, `*.p12`), and `/tmp/cread-qa/` screenshots out of Git.

### 5.2 Spec-Aligned Branching Strategy
Create feature branches that map 1:1 to the active `.kiro/specs/`:
- `feat/01-theme-and-primitives`
- `feat/02-skia-liquid-engine`
- `feat/03-spooky-haunting-layer`
- `feat/04-onboarding-and-card`
- `feat/05-today-streak-quests`
- `feat/06-library-and-shelf-engine`
- `feat/07-reader-aids-and-checkpoints`
- `feat/08-races-leagues-and-clubs`
- Use `fix/<spec-number>-<short-slug>` when running a Kiro **Bugfix Spec** (`bugfix.md`).

### 5.3 Pre-Commit Verification Gate
Before marking any task in `tasks.md` complete or creating a Git commit, verify:
1. **TypeScript & Lint Gate:** `npx tsc --noEmit` exits with code `0`.
2. **Test / Emulator QA Gate:** Unit tests (`npx jest --passWithNoTests`) and/or pass with zero `ReactNativeJS:E`, `AndroidRuntime:E`, or `Skia:E` errors in `logcat`.
3. **Spec Task Synchronization:** The corresponding checkbox in `.kiro/specs/<spec-name>/tasks.md` is updated from `- [ ]` to `- [x]` in the same commit as the implementation code.

### 5.4 Atomic Conventional Commits
Commit after each completed task or task wave using Conventional Commits tied to the spec ID and task number, any tasks you've completed so far should be committed by feature and tasks:
```text
<type>(<spec-scope>): <concise summary> [Task <wave.task>]

- Ported from: web-prototype/<file> (<lines or section>)
- Day/Spooky parity: verified
- Reduced motion (calm): verified