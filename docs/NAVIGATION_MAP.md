# ORACULUM — Navigation Map

## 1. Entry & Onboarding Routes
| Route | Screen | Behaviour |
| --- | --- | --- |
| `/` | Root Gate | Redirects to `/welcome` on first visit (`!hasSeenOpening`), `/onboarding` if opening seen without onboarding (`!onboardingCompleted`), or last visited realm (`/observatory` by default) on subsequent visits. |
| `/welcome` | Opening Screen | Hanging antique tavern sign beneath crescent moon & starfield. Can always be replayed from Settings → Appearance. |
| `/onboarding` | Optional 4-Step Setup | Identity, Atmosphere & Units, Daily Rhythm (university/work/curfew/equipment), Intentions & Reminders. Every step is skippable. |

## 2. Primary Realms & RPG Wing
Every navigation item displays both its poetic title and a clear practical label.

### Primary 7 Life-Management Realms
1. `/observatory` — **The Observatory** *(Home Dashboard)*
2. `/scriptorium` — **The Scriptorium** *(Book Journal)*
3. `/almanac` — **The Almanac** *(Calendar & Tasks)*
4. `/sanctuary` — **The Sanctuary** *(Fitness & Wellbeing)*
5. `/academy` — **The Academy** *(Study & Career)*
6. `/athenaeum` — **The Athenaeum** *(Reading Library)*
7. `/treasury` — **The Treasury** *(Finance)*

### Adventurer's Wing (RPG Progression)
8. `/guild` — **The Guild** *(RPG & Quests)*

### Utility Route
- `/settings` — **Settings** *(Profile, Appearance & Custom Themes, Schedule, Units, Notifications, Privacy & Data)*

## 3. Responsive Chrome
- **Desktop (`>= 768px`):** Collapsible left sidebar with character summary plate (avatar, name, level, XP bar), 7 primary realms, divider, The Guild, and Settings. Top header bar with Back button, Realm Title, Global Search (`Ctrl+K`), Quick-Add, Theme Switcher, Notification Centre, and Profile pill.
- **Mobile (`< 768px`):** Compact fixed bottom navigation bar featuring 4 frequently accessed realms (**Observatory**, **Scriptorium**, **Almanac**, **Guild**) + **More** drawer button revealing **Sanctuary**, **Academy**, **Athenaeum**, **Treasury**, **Settings**, and quick Theme Switcher.
