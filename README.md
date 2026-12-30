# ORACULUM

> *A Personal Universe.*

ORACULUM is a local-first personal life-management web application and packaged Windows desktop app wrapped in an enchanted midnight library and celestial watercolour aesthetic. It brings daily organisation, book-style journaling, fitness and wellbeing tracking, academic planning, reading lists, personal finance, non-punitive RPG progression, and an interactive **Desktop Cat Companion** together inside a single private workspace — with all user data stored locally in IndexedDB (`oraculum_v1`).

---

## Table of Contents

- [What This Repo Does](#what-this-repo-does)
- [Languages & Stack](#languages--stack)
- [Architecture](#architecture)
- [General Sequence Flows](#general-sequence-flows)
- [How to Launch Locally](#how-to-launch-locally)
- [How to Build](#how-to-build)
- [How to Test](#how-to-test)
- [Dependencies (What It Depends On)](#dependencies-what-it-depends-on)
- [Dependents (What Depends On It)](#dependents-what-depends-on-it)
- [Further Documentation](#further-documentation)

---

## What This Repo Does

ORACULUM organises everyday life into **eight interconnected realms**, a Settings hub, and an independent **Enchanted Black Cat** desktop companion:

| Realm | Route | Practical Role | Key Capabilities |
| --- | --- | --- | --- |
| **The Observatory** | `/observatory` | Home Dashboard | Character Plate, side-by-side Hydration & Daily Steps widgets (7d/30d trends, honest empty states), Daily Constellation affirmations, customisable Mastery Radar, live Treasury snapshot, and rearrangeable widgets |
| **The Scriptorium** | `/scriptorium` | Book Journal | Primary hardcover monthly journal (`January`–`December` tabs with exact day/leap-year counts), 3D book-opening & curling page-flip animations, two-page desktop spread / swipeable mobile layout, rich-text autosave, optional extra books, and salted SHA-256 app-level lock |
| **The Almanac** | `/almanac` | Calendar & Tasks | Month/Week/Day/Agenda calendar with seasonal botanical/lunar artwork, desktop drag-and-drop rescheduling, tasks, and non-punitive habits |
| **The Sanctuary** | `/sanctuary` | Fitness & Wellbeing | Exercise library, custom workout plan builder (per-set reps/weights), live workout runner & progression charts, plus Hydration, Daily Steps, Sleep, Measurements, Skincare AM/PM, and optional private cycle tracking |
| **The Academy** | `/academy` | Study & Career | Cross-route persistent Pomodoro/Stopwatch/Custom/Break timer, study session logs, subjects, exams/deadlines, project milestones, and certificates portfolio |
| **The Athenaeum** | `/athenaeum` | Reading Library | Illustrated enchanted bookshelf across genre shelves (73 seeded TBR titles), series/author groupings, page progress logs, ratings, quotes, and reading statistics |
| **The Treasury** | `/treasury` | Finance & Budgeting | INR-default personal vault with savings-first monthly allocation (`₹10k–₹13k` presets, `₹3,000+` reserved savings target), optional rollover, daily spending allowance, non-double-counted savings contributions, category budgets, duplicate entry guard, SVG charts, and CSV export |
| **The Guild** | `/guild` | RPG & Quests | Quest Board, curfew- & schedule-aware Side Quest Generator ("Surprise Me"), Mastery Tree, Achievement Hall, Reward Vault, and non-punitive XP progression (missed days never deduct XP) |

### Additional Routes & Desktop Companion

- **`/welcome`** — Opening tavern screen.
- **`/onboarding`** — First-visit profile, unit, schedule, and theme setup.
- **`/settings`** — Profile, units/goals, central theme switcher & custom themes, notifications, simplified **Companion Settings**, privacy lock, JSON backup/restore, and reset.
- **`/companion`** — Dedicated transparent, frameless, click-through **Electron** desktop companion window featuring a calm upright seated charcoal-black cat in a midnight-blue celestial hoodie (hood **always up**), rendered from **30 curated HD `480×300` transparent PNG frames** (`idle_hd`, `walk_hd`, `sheet_hd`) on a HiDPI HTML5 `<canvas>`.
  - **Calm by default:** Stays quietly seated in its saved resting position — **no** automatic cursor following and **no** random wandering.
  - **Notification-driven movement:** Walks smoothly out (4-legged `walk_hd`) **only** when a real ORACULUM notification arrives, displays a speech bubble (`Complete`, action link, `Snooze`, `Dismiss`), and walks smoothly back to its exact saved resting position afterwards.
  - **Deliberate interactions:** Head petting & purring, nose boop, explicit **Play Mode** (glowing Star Toy), deliberate drag-and-reposition, subtle one-shot miniature realm props, system tray menu, and `Alt + Shift + C` show/hide shortcut.

---

## Languages & Stack

| Layer | Technology |
| --- | --- |
| **Primary Language** | **TypeScript `^5.8.2`** (strict mode, ES modules via `.ts` / `.tsx`) |
| **Desktop & Tooling Scripts** | **JavaScript** — CommonJS (`electron/*.cjs`) for the Electron main/preload/launcher shell, and ES modules (`scripts/extract-companion-sprites.mjs`) for HD sprite extraction |
| **UI Framework** | **React `^19.1.0`** + **React DOM `^19.1.0`** |
| **Routing** | **React Router DOM `^7.5.0`** (`BrowserRouter`) |
| **Styling & Theming** | **CSS3** + **Tailwind CSS `^4.1.3`** (`@tailwindcss/vite`) with central CSS custom-property tokens (`src/styles/tokens.css`, `textures.css`, `scriptorium.css`, `athenaeum.css`, `companion.css`) |
| **Markup & Graphics** | **HTML5** (`index.html`), HiDPI **Canvas 2D** sprite renderer, inline **SVG** celestial/botanical illustrations & charts, local raster artwork (`public/art/*.jpg`, `public/companion/**/*.png`) |
| **Local Persistence** | **IndexedDB** via **Dexie `^4.0.11`** (`oraculum_v1`, 37 object stores across schema v1 & v2), **`localStorage`** (active study timer, companion reminder throttle, web companion coordinates), and **Electron `userData/companion-state.json`** (native window resting position, size, visibility, always-on-top, login preference) |
| **Build & Packaging** | **Vite `^6.2.5`** (`@vitejs/plugin-react ^4.3.4`), **Electron `^45.8.2`**, **`electron-builder ^26.18.0`** |
| **Browser & OS APIs** | Web Crypto API (`SHA-256` salted journal lock hash), Web Audio API (companion purr/meow/chirp/notification chimes), Blob/URL API (JSON & CSV export), Notifications API (opt-in), Electron `BrowserWindow` / `Tray` / `ipcMain` / `screen` / `powerMonitor` |

---

## Architecture

ORACULUM uses a **layered, local-first client architecture** with zero required backend server. The optional **Electron** shell wraps the exact same compiled `dist/` bundle in two windows: the main application window and an independent transparent, frameless, click-through `/companion` window communicating over Electron IPC and `BroadcastChannel`.

```mermaid
flowchart TD
    subgraph Desktop["Electron Desktop Shell (Optional — electron/*.cjs)"]
        Main["electron/main.cjs (Main Process, Tray, Static dist/ Server, IPC)"]
        Preload["electron/preload.cjs (window.oraculumDesktop bridge)"]
        CompState[("userData/companion-state.json")]
        Main <--> CompState
        Main <--> Preload
    end

    subgraph Renderer["Web / Renderer App (React 19 + Router v7)"]
        Pages["src/pages/* (8 Realms + Welcome, Onboarding, Settings, CompanionWindowPage)"]
        Components["src/components/* (UI primitives, CelestialArt, Widgets, Companion)"]
        Contexts["src/context/* (AppContext, StudyTimerContext, ToastContext)"]
        Bridge["companionBridge.ts (BroadcastChannel + window.oraculumDesktop)"]
        Pages --> Components
        Pages --> Contexts
        Components --> Contexts
        Components <--> Bridge
    end

    Preload <--> Bridge
    Pages --> Repos["src/data/repositories/* (14 domain repos + backupService.ts)"]
    Components --> Repos
    Contexts --> Repos
    Repos --> Math["Pure Logic (oraculumMath, treasuryCalculations, monthlyJournalMath, sanctuaryMath, companionRules, companionAnimationEngine, companionStateMachine)"]
    Repos --> DB["Dexie.js v4 (src/data/db.ts — oraculum_v1, 37 stores)"]
    Contexts --> LS["localStorage (Study Timer, prompt throttle, web coords)"]
    DB --> IDB[("Browser IndexedDB")]
```

### Directory Map

```text
.
├── index.html                        # Root HTML entry point
├── package.json                      # Scripts, build config & dependencies
├── tsconfig.json                     # TypeScript project references (app + node)
├── tsconfig.app.json                 # App TypeScript compiler settings
├── tsconfig.node.json                # Vite config TypeScript compiler settings
├── vite.config.ts                    # Vite + React + Tailwind v4 config (ignores release/)
├── electron/
│   ├── main.cjs                      # Electron main process, static dist/ server, tray, IPC & --smoke-test
│   ├── preload.cjs                   # Safe contextBridge API (`window.oraculumDesktop`)
│   └── launch.cjs                    # Local launcher helper for dev/prod desktop modes
├── scripts/
│   └── extract-companion-sprites.mjs # Extracts & normalises 30 crisp HD 480x300 transparent PNGs
├── public/
│   ├── art/                          # Local watercolour banner artwork (JPG)
│   └── companion/
│       ├── idle_hd/                  # 9 crisp upright seated idle PNG frames
│       ├── walk_hd/                  # 12 crisp 4-legged walk PNG frames
│       ├── sheet_hd/                 # 9 curated expression/pet/cuddle/play/star PNG frames
│       └── manifest/animations.json  # Manifest v3 (30 uniform 480x300 frames, hoodAlwaysUp: true)
├── docs/                             # PRD, architecture, data models, design system, nav map, milestones
└── src/
    ├── main.tsx                      # React root bootstrap
    ├── App.tsx                       # Error boundary, providers & route definitions
    ├── config/realms.ts              # Canonical realm metadata, labels, routes & accents
    ├── context/                      # AppContext, StudyTimerContext, ToastContext
    ├── components/
    │   ├── academy/                  # StudyTimerPanel
    │   ├── almanac/                  # AlmanacMonthArtwork
    │   ├── athenaeum/                # EnchantedBookshelf, BookCoverArt, BookDetailModal
    │   ├── celestial/                # StarfieldBackdrop, AvatarEmblem, RealmAtmosphereArt
    │   ├── companion/                # EnchantedCatCompanion, CompanionSpriteStage, CompanionSettingsSection
    │   ├── layout/                   # AppShell (sidebar, bottom nav, modals)
    │   ├── observatory/              # HydrationWidget, StepsWidget, DailyConstellationWidget, MasteryRadarChart
    │   ├── sanctuary/                # ActiveWorkoutRunner, WorkoutPlanBuilderModal, WorkoutProgressCharts
    │   ├── scriptorium/              # PhysicalBookReader (3D hardcover & page-flip editor)
    │   ├── treasury/                 # TreasuryCharts (SVG visualisations)
    │   └── ui/                       # Badge, Button, Card, EmptyState, FormFields, Modal, Tabs, ToastContainer
    ├── data/
    │   ├── db.ts                     # Dexie schema (oraculum_v1 — v1: 35 stores, v2: +2 Treasury stores)
    │   ├── seed.ts                   # Idempotent database bootstrap & calm companion defaults
    │   ├── themes.ts                 # Built-in themes & CSS custom-property applicator
    │   ├── chimeSound.ts             # Web Audio notification chime
    │   ├── companionAnimationEngine.ts # 17 curated HD states, walking physics & calm idle picker
    │   ├── companionStateMachine.ts  # ~4cm DPI sizing, hood-always-up, petting accumulator, workArea clamping
    │   ├── companionBridge.ts        # Cross-window BroadcastChannel + Electron IPC abstraction
    │   ├── companionRules.ts         # Quiet/waking hours, reminder selection & throttling
    │   ├── companionSounds.ts        # Web Audio purr/meow/chirp/notification/sparkle synthesis
    │   ├── monthlyJournalMath.ts     # Calendar & leap-year journal calculations
    │   ├── oraculumMath.ts           # Hydration, steps, curfew, XP level math & side quests
    │   ├── sanctuaryMath.ts          # Workout builder & progression calculations
    │   ├── treasuryCalculations.ts   # Daily/monthly budgets, savings-first & rollover math
    │   ├── tbrSeed.ts                # Initial Athenaeum reading list (73 titles)
    │   ├── authorCollectionsSeed.ts  # Author collections metadata
    │   ├── repositories/             # 14 domain repositories + backupService.ts (15 files)
    │   └── __tests__/                # 6 pure TypeScript unit test suites
    ├── pages/                        # 8 realm screens + Opening, Onboarding, Settings, CompanionWindowPage
    ├── styles/                       # index.css, tokens.css, textures.css, scriptorium.css, athenaeum.css, companion.css
    └── types/models.ts               # Shared TypeScript interfaces (`BaseEntity` + all domain entities)
```

### Key Architectural Decisions

- **Repository Boundary:** Domain persistence flows through `src/data/repositories/*` and `backupService.ts`. Every entity extends `BaseEntity` (`id`, `createdAt`, `updatedAt` ISO-8601 UTC strings), keeping the data layer clean for optional future cloud sync.
- **Database Schema (`oraculum_v1`):** Dexie v4 manages 37 object stores (`version(1)` defines 35 stores across profile/settings/themes/notifications, Almanac, Scriptorium, Sanctuary, Academy, Athenaeum, Treasury, and Guild; `version(2)` adds `treasuryConfig` and `savingsContributions`).
- **Central Theme Tokens:** `src/data/themes.ts` writes active palette variables (`--bg-canvas`, `--bg-surface`, `--bg-surface-elevated`, `--bg-input`, `--accent-primary`, `--accent-arcane`, `--accent-blush`, `--wash-*`, `--glow-accent`, etc.) to `:root` so every realm updates consistently across dark and light themes.
- **Transparent HiDPI Companion Rendering:** `CompanionSpriteStage.tsx` preloads all 30 uniform `480×300` PNGs upfront and renders onto a `devicePixelRatio`-scaled transparent `<canvas>` with `ctx.clearRect()` before every draw, preventing black boxes, size jumps, and flicker.
- **Non-Persistent Temporary Movement:** In Electron, `companion:move-by` and `companion:set-position` accept a `persist` flag so notification walk-outs and Star Toy play (`persist = false`) never overwrite the user's saved resting coordinates (`desktopState.x/y`).
- **Privacy Model:** All records stay local to the user's browser or Electron profile. The optional Scriptorium lock hashes passcodes with salted Web Crypto `SHA-256` for **application-level local privacy** (not full-disk encryption against DevTools).

---

## General Sequence Flows

### 1. App Startup & Local-First Boot

```mermaid
sequenceDiagram
    actor User
    participant App as AppProvider (App.tsx)
    participant Seed as initializeDatabase (seed.ts)
    participant DB as Dexie (oraculum_v1)
    participant Theme as themes.ts
    participant Router as RootRedirect

    User->>App: Open http://localhost:5173 (or ORACULUM.exe)
    App->>Seed: Boot database (idempotent)
    Seed->>DB: Ensure profile, settings, themes, starter journal & TBR seeds exist
    DB-->>Seed: Ready state + existing user data preserved
    Seed-->>App: Hydrate profile, settings, active theme & unread notifications
    App->>Theme: Apply active theme CSS tokens to :root
    App->>Router: Resolve initial route
    alt First visit (!hasSeenOpening)
        Router-->>User: Navigate to /welcome
    else Onboarding incomplete
        Router-->>User: Navigate to /onboarding
    else Returning user
        Router-->>User: Navigate to lastVisitedRoute (default /observatory)
    end
```

### 2. Activity Logging, Persistence & XP Progression

```mermaid
sequenceDiagram
    actor User
    participant UI as Realm Widget / Page
    participant Repo as Domain Repository
    participant Math as Pure Math Module
    participant DB as Dexie (oraculum_v1)
    participant Guild as guildRepository

    User->>UI: Log water, steps, expense, workout, reading, or study session
    UI->>Repo: Call typed mutation (e.g. addIntake / addSteps / addTransaction)
    Repo->>Math: Validate & compute totals, goal checks & duplicate guard
    Repo->>DB: Persist entity in IndexedDB
    opt Eligible milestone not yet awarded
        Repo->>Guild: awardXp(dedupeKey, amount)
        Guild->>DB: Record xpHistory & update profile level/XP
    end
    Repo-->>UI: Return updated summary
    UI-->>User: Immediate UI, chart & dashboard update
```

### 3. Desktop Cat Companion Notification Walk-Out & Return-to-Rest

```mermaid
sequenceDiagram
    participant Shell as ORACULUM DB / Summon Signal
    participant Cat as EnchantedCatCompanion
    participant IPC as electron/main.cjs (or web pos)
    actor User

    Shell->>Cat: Real notification due (quiet/waking hours & goal checks passed)
    Cat->>Cat: Capture exact restingPos & play notice (420 ms) + soft chime
    loop Smooth 4-legged walk_hd frames
        Cat->>IPC: moveWindowBy(dx, dy, persist=false)
    end
    Cat-->>User: Arrive inward & show speech bubble (Complete / Open / Snooze / Dismiss)
    User->>Cat: Dismiss, Snooze, Complete, or timeout (16s)
    loop Smooth 4-legged walk_hd back home
        Cat->>IPC: moveWindowBy(dx, dy, persist=false)
    end
    Cat->>IPC: setWindowPosition(restingX, restingY, persist=false)
    Cat-->>User: Snap cleanly to exact resting coords & resume calm upright idle
```

### Additional Flows

- **Cross-Route Study Timer:** `StudyTimerContext` persists timer state in `localStorage` so Pomodoro, Stopwatch, Custom, and Break timers run uninterrupted across realms.
- **Data Portability & Backup:** `src/data/repositories/backupService.ts` provides full JSON export, validated transactional import, and confirmed reset; `treasuryRepository.exportTreasuryCsv` exports financial transactions and savings contributions to CSV.

---

## How to Launch Locally

### Prerequisites

- **Node.js** `22.6+` (recommended: **Node.js `24+`** so unit tests run directly with `--experimental-strip-types`)
- **npm** (included with Node.js)

### Web App (Vite Dev Server — No Backend Required)

```bash
git clone https://github.com/zoyacmd/oraculum.git
cd oraculum
npm install
npm run dev
```

To explicitly pin port `5173`:

```bash
npm run dev -- --port 5173
```

Open **`http://localhost:5173`** in your browser. Press **`Ctrl + C`** to stop the server.

### Production Web Preview

```bash
npm run build
npm run preview
```

Serves the compiled `dist/` bundle locally (typically at `http://localhost:4173`).

### Electron Desktop Companion & Standalone Windows App

```bash
# Development mode (requires `npm run dev` running on http://localhost:5173)
npm run desktop

# Production preview mode (serves dist/ locally from Electron without Vite)
npm run build
npm run desktop:prod

# Package standalone Windows desktop app -> release/win-unpacked/ORACULUM.exe
npm run package:win
```

On Windows PowerShell (skipping code-signing discovery for local builds):

```powershell
$env:CSC_IDENTITY_AUTO_DISCOVERY = 'false'
npm.cmd run package:win

# Launch the standalone Windows desktop app independently of any dev server:
.\release\win-unpacked\ORACULUM.exe
```

> **Windows PowerShell tip:** If execution policy blocks `.ps1` shims, replace `npm` and `npx` with `npm.cmd` and `npx.cmd`.

---

## How to Build

```bash
# 1. Typecheck the app project (root tsconfig.json uses project references)
npx tsc -p tsconfig.app.json --noEmit

# 2. Build the production web bundle (`tsc -b && vite build` -> dist/)
npm run build

# 3. Package the standalone Windows Electron app -> release/win-unpacked/ORACULUM.exe
npm run package:win

# Optional: Regenerate the 30 curated HD 480x300 companion PNGs + manifest v3
node scripts/extract-companion-sprites.mjs
```

---

## How to Test

Pure TypeScript unit tests live under `src/data/__tests__/` and run directly on Node.js with `--experimental-strip-types` (no browser/IndexedDB required):

| Test Suite | Coverage |
| --- | --- |
| `src/data/__tests__/treasuryCalculations.test.ts` | Daily/monthly budgets, savings-first allocation, rollover logic, category budgets, starter plan scaling, duplicate detection, and non-double-counting of `'Savings'` transfers |
| `src/data/__tests__/hydrationAndGuild.test.ts` | Daily hydration totals, local-date reset, 7d/30d trends, honest empty-state steps, step trends, curfew-aware side quests, and XP level thresholds |
| `src/data/__tests__/athenaeumTbr.test.ts` | Initial 73-book TBR collection integrity across 6 genres (each with `>= 5` books) |
| `src/data/__tests__/sanctuaryBuilder.test.ts` | Custom workout plan builder, per-set rep/weight logic, and progression math |
| `src/data/__tests__/monthlyJournalAndCompanion.test.ts` | Calendar & leap-year day counts, month unlocking, quiet/waking hours, hydration goal/interval stop rules, `cat:steps` nudges, and genre classification |
| `src/data/__tests__/desktopCompanion.test.ts` | All 17 curated HD states (zero blurry atlas refs), priority/interruption rules, hood-always-up invariant, calm defaults (no cursor follow / no wandering), notification target clamping & exact return-to-rest snap, multi-monitor clamping, all 8 realm activities, and 30-frame `480×300` manifest v3 integrity |

### Run Typecheck & All 6 Unit Tests

**Bash / macOS / Linux:**

```bash
npx tsc -p tsconfig.app.json --noEmit || exit 1
for t in \
  src/data/__tests__/treasuryCalculations.test.ts \
  src/data/__tests__/hydrationAndGuild.test.ts \
  src/data/__tests__/athenaeumTbr.test.ts \
  src/data/__tests__/sanctuaryBuilder.test.ts \
  src/data/__tests__/monthlyJournalAndCompanion.test.ts \
  src/data/__tests__/desktopCompanion.test.ts; do
  echo "Running $t..."
  node --experimental-strip-types "$t" || exit 1
done
```

**Windows PowerShell:**

```powershell
npx.cmd tsc -p tsconfig.app.json --noEmit
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$tests = @(
  'src/data/__tests__/treasuryCalculations.test.ts',
  'src/data/__tests__/hydrationAndGuild.test.ts',
  'src/data/__tests__/athenaeumTbr.test.ts',
  'src/data/__tests__/sanctuaryBuilder.test.ts',
  'src/data/__tests__/monthlyJournalAndCompanion.test.ts',
  'src/data/__tests__/desktopCompanion.test.ts'
)
foreach ($t in $tests) {
  Write-Host "Running $t..."
  node --experimental-strip-types $t
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}
```

### Electron Transparent-Window Smoke Test (Windows PowerShell)

Verifies native transparent window creation, `rgba(0, 0, 0, 0)` backgrounds, `cornerAlphas: [0, 0, 0, 0]`, `alwaysOnTop`, and that temporary movement preserves exact saved resting coordinates (`tempMovePreservesRestingPos: true`):

```powershell
Start-Process `
  -FilePath '.\release\win-unpacked\ORACULUM.exe' `
  -ArgumentList '--smoke-test' `
  -Wait `
  -RedirectStandardOutput '.\smoke_out.txt' `
  -RedirectStandardError '.\smoke_err.txt'
Get-Content '.\smoke_out.txt' -Raw
```

> Note: There is currently no `npm test` script or automated Playwright/E2E suite configured in `package.json`.

---

## Dependencies (What It Depends On)

Exact packages declared in [`package.json`](package.json):

### Runtime Dependencies

| Package | Version | Purpose |
| --- | --- | --- |
| `dexie` | `^4.0.11` | Typed IndexedDB wrapper for local-first storage (`oraculum_v1`) |
| `lucide-react` | `^0.487.0` | Icon library used alongside custom inline SVGs |
| `react` | `^19.1.0` | UI component model and state/context primitives |
| `react-dom` | `^19.1.0` | DOM rendering for web and Electron renderer windows |
| `react-router-dom` | `^7.5.0` | Client-side routing across all 8 realms, onboarding, settings, and `/companion` |

### Development, Desktop & Asset Dependencies

| Package | Version | Purpose |
| --- | --- | --- |
| `@tailwindcss/vite` | `^4.1.3` | Vite plugin for Tailwind CSS v4 |
| `@types/react` | `^19.1.0` | TypeScript definitions for React |
| `@types/react-dom` | `^19.1.0` | TypeScript definitions for React DOM |
| `@vitejs/plugin-react` | `^4.3.4` | React Fast Refresh and JSX transformation in Vite |
| `electron` | `^45.8.2` | Native Windows desktop runtime and transparent companion window |
| `electron-builder` | `^26.18.0` | Packages `dist/` + `electron/*` into `release/win-unpacked/ORACULUM.exe` |
| `omggif` | `^1.0.10` | GIF frame decoding in `scripts/extract-companion-sprites.mjs` |
| `pngjs` | `^7.0.0` | PNG reading/writing & alpha inspection in `scripts/extract-companion-sprites.mjs` |
| `tailwindcss` | `^4.1.3` | Utility-first CSS framework |
| `typescript` | `^5.8.2` | Static typechecking (`tsc -b` / `tsc -p tsconfig.app.json --noEmit`) |
| `vite` | `^6.2.5` | Development server and production bundler |

---

## Dependents (What Depends On It)

ORACULUM is a **standalone, private application** (`"private": true` in `package.json`), not a published npm package or backend API. **No external repositories, packages, or downstream services depend on this repo.**

Internally, user data, the packaged desktop shell, and any future companion apps (see `docs/PRD.md`) rely on these contracts:

- **IndexedDB schema:** `oraculum_v1` (Dexie v2, 37 stores) defined in [`src/data/db.ts`](src/data/db.ts)
- **JSON backup format:** Exported and restored via [`src/data/repositories/backupService.ts`](src/data/repositories/backupService.ts)
- **Treasury CSV export:** Generated by `treasuryRepository.exportTreasuryCsv` in [`src/data/repositories/treasuryRepository.ts`](src/data/repositories/treasuryRepository.ts)
- **Companion sprite manifest:** `public/companion/manifest/animations.json` (`version: 3`, 30 uniform `480×300` PNGs, `hoodAlwaysUp: true`)
- **Electron IPC contract:** `window.oraculumDesktop` exposed by [`electron/preload.cjs`](electron/preload.cjs) and typed in [`src/data/companionBridge.ts`](src/data/companionBridge.ts)
- **Desktop window state file:** `userData/companion-state.json` persisted by [`electron/main.cjs`](electron/main.cjs)

---

## Further Documentation

- [`docs/PRD.md`](docs/PRD.md) — Product requirements & core philosophy
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Technical architecture & privacy model
- [`docs/DATA_MODELS.md`](docs/DATA_MODELS.md) — Domain entity schemas
- [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) — Colour palette, typography & surface rules
- [`docs/NAVIGATION_MAP.md`](docs/NAVIGATION_MAP.md) — Realm routing & navigation structure
- [`docs/MILESTONES.md`](docs/MILESTONES.md) — Development milestones
