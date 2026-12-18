# ORACULUM — Product Requirements Document (PRD)

**Tagline:** *A Personal Universe.*  
**Version:** 1.0 (Web Application)

## 1. Vision & Purpose
ORACULUM is a personal life-management web application built around a cohesive **Vintage Secret Tavern × Celestial Fantasy × Mysterious Midnight** aesthetic. It brings together daily organisation, book-style journaling, fitness and wellbeing tracking, academic planning, reading logs, personal finance, affirmations, and a gentle RPG progression system inside a single atmospheric world.

## 2. Core Philosophy
1. **Progress matters more than perfection.** Small steps count; the system celebrates showing up.
2. **Consistency without punishment.** Missed days never deduct XP, break worthiness, or impose punitive penalties.
3. **User ownership of personal data.** All personal data is stored locally in the user's browser with full JSON export, import, and reset controls.
4. **Every major feature is genuinely functional.** No static mockups or placeholder saves; every action writes to persistent storage.
5. **Growth without obsession.** XP rewards study, movement, reading, reflection, and self-care — **never** weight loss, calorie restriction, skipping meals, or reducing body measurements.
6. **Rest is legitimate progress.** Rest days, reflection quests, and self-care rituals are first-class parts of the system.
7. **Beauty paired with clarity.** Poetic realm names always carry clear practical labels so usability never suffers.

## 3. The Eight Realms
| Realm | Practical Role | Core Purpose |
| --- | --- | --- |
| **The Observatory** | Home Dashboard | Character overview, customisable Mastery Radar Chart, Daily Constellation affirmation, daily summary, upcoming deadlines, quick actions, and widget layout customisation. |
| **The Scriptorium** | Book-Style Journal | Multi-book shelf, two-page desktop / single-page mobile reading interface, rich-text dated entries, bookmarks, calendar index, search, and app-level journal lock. |
| **The Almanac** | Calendar & Tasks | Independent day/week/month/agenda calendar, tasks, recurring events, drag-and-drop desktop scheduling, reminders foundation, and quest links. |
| **The Sanctuary** | Fitness & Wellbeing | Exercise library, custom workout builder (sets/reps/weight/rest), live workout logger, body measurements with full history, hydration, steps/activity, sleep, AM/PM skincare, private cycle log, and data-backed charts. |
| **The Academy** | Study & Career | Subjects, Pomodoro/stopwatch/custom study timer, study session history, academic deadlines, project & milestone tracker, and certificates portfolio. |
| **The Athenaeum** | Reading Library | Shelves (Want to Read, Currently Reading, Finished, Paused, Abandoned), daily page progress, quotes, reviews, annual goals, and gentle reading stats. |
| **The Treasury** | Finance Tracker | Income, expenses, categories, budgets, recurring entries, savings goals, and visual summaries defaulting to **INR** (configurable currency). |
| **The Guild** | RPG Progression Centre | Character Sheet, XP & Level system, Mastery Tree, Quest Board, Schedule- & Curfew-aware Side Quest Generator ("Surprise Me"), Achievement Hall, and Reward Vault. |

## 4. Non-Goals for v1
- Native Android or Windows desktop widget binaries (planned for future phases).
- Cloud sync or multi-device login (architecture is repository-abstracted for future Supabase/backend sync).
- Automatic health tracker/calendar OAuth integrations.
- Unverified AI claims (built-in side quest generation is deterministic and schedule-aware).
