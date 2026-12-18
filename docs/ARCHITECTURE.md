# ORACULUM — Technical Architecture

## 1. Technology Stack
- **UI Framework:** React 19 + TypeScript (strict mode)
- **Build Tooling:** Vite 6 + `@tailwindcss/vite` (Tailwind CSS v4)
- **Routing:** React Router v7 (`BrowserRouter`)
- **Local Persistence:** IndexedDB via **Dexie.js v4**
- **Icons & Art:** `lucide-react` for clean UI iconography + bespoke inline SVGs for celestial/tavern illustrations and avatar emblems.

**Rationale:** This stack keeps dependencies minimal, compiles quickly, gives full TypeScript safety across 35 data stores, and requires zero backend setup while storing large rich-text journal entries, workout histories, and financial logs reliably in IndexedDB.

## 2. Folder Structure
```text
src/
  components/
    celestial/    # Starfield backdrop, hanging tavern sign, avatar emblems, dividers
    layout/       # AppShell (desktop sidebar, mobile bottom nav, global search, quick-add, notifications)
    ui/           # Reusable Button, Card, Modal, FormFields, Badge, Tabs, EmptyState, Toast
  config/
    realms.ts     # Canonical realm routes, practical labels, milestone metadata
  context/
    AppContext.tsx
    ToastContext.tsx
  data/
    db.ts         # Dexie database schema (oraculum_v1)
    seed.ts       # Idempotent initialization & default presets
    themes.ts     # Built-in themes + CSS variable application
    repositories/ # Data access boundary (profile, settings, themes, notifications, backup)
  pages/          # OpeningScreen, OnboardingPage, SettingsPage, RealmFoundationPage, realm pages
  styles/         # tokens.css, textures.css, index.css
  types/          # models.ts — strongly typed interfaces for all domain entities
```

## 3. Repository & Cloud-Readiness Pattern
- UI components never call `localStorage` or raw Dexie queries directly for domain mutations.
- All persistence flows through `src/data/repositories/*` (and `src/data/backupService.ts`).
- Every entity extends `BaseEntity` (`id`, `createdAt`, `updatedAt` in ISO-8601 UTC strings), enabling straightforward future synchronization with Supabase or another backend without rewriting UI screens.

## 4. Privacy & Security Model
- **Local-First Storage:** Sensitive records (journal books/entries, menstrual tracking, body measurements, financial transactions) remain strictly in the user's local browser IndexedDB.
- **No Sensitive Console Logging:** Repositories and error handlers avoid printing user journal content, health logs, or financial data.
- **Journal Lock (App-Level Privacy):** The Privacy settings allow setting a passcode hashed locally with Web Crypto `SHA-256` (salted). We explicitly document to the user that this is **application-level local privacy** within the browser, not cryptographic end-to-end encryption against someone with full local filesystem/DevTools access.
- **Data Portability:** Full JSON backup export, validated transactional JSON import, and confirmed full reset are built into `backupService.ts`.

## 5. Error Handling & Resilience
- Root `AppErrorBoundary` catches unexpected render failures and offers safe recovery without losing stored IndexedDB data.
- Database initialization is idempotent; missing settings or themes are repaired cleanly on boot.
