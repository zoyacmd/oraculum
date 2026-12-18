# ORACULUM — Database & Data Models

**Engine:** IndexedDB via Dexie (`oraculum_v1`)  
**Common Fields:** Every stored record carries `id`, `createdAt`, and `updatedAt` (ISO-8601 strings) to support reliable ordering, backup/restore, and future cloud sync.

## Stores Overview (37 Tables, Dexie v2)

### Core & Preferences
1. `profiles` — User character profile (`name`, `characterTitle`, `avatarId`, `avatarDataUrl`, `bio`, `personalGoals`, `level`, `currentXp`, `totalXp`, `xpToNextLevel`, `hasSeenOpening`, `onboardingCompleted`, `radarAttributes`).
2. `settings` — `activeThemeId`, `reducedMotion`, `fontScale`, `sidebarCollapsed`, `units` (`kg`, `cm`, `ml`, `INR` defaults), `schedule` (university/work hours, configurable `curfewTime: '19:00'`, `curfewEnabled`, `restDays`, `availableEquipment`), `notifications`, `privacy` (`journalLockEnabled`, `journalPinHash`, `hideSensitiveOnDashboard`), `dashboardLayout`, `lastVisitedRoute`.
3. `themes` — Built-in and user-created custom `ThemeDefinition` objects.
4. `notifications` — In-app notification centre records (`title`, `message`, `category`, `read`, `actionRoute`).

### Tasks, Habits & Calendar (The Almanac)
5. `tasks` — To-dos with priority, category, due date, recurrence, notes, quest link.
6. `habits` — Daily/weekly/custom schedules, paused state, completion date history (non-punitive).
7. `calendarEvents` — Events, exams, deadlines, birthdays, milestones, colour coding, recurrence.

### Journaling (The Scriptorium)
8. `journalBooks` — Physical book metadata (title, subtitle, cover colour/image, spine style, archive/privacy flags).
9. `journalEntries` — Dated rich-text entries (`bookId`, `title`, `contentHtml`, `mood`, `tags`, `isBookmarked`, `isFavorite`, `attachments`).

### Fitness & Wellbeing (The Sanctuary)
10. `exercises` — Exercise library (name, category, muscle group, equipment, instructions, difficulty).
11. `workoutPlans` — Custom workout routines with ordered exercise targets (sets, reps, weight, duration, rest).
12. `workoutSessions` — Logged workouts with per-set completion data.
13. `measurements` — Append-only historical body measurements (`type`, `value`, `unit`, `date`, `notes`).
14. `hydrationLogs` — Daily water intake entries & glass presets.
15. `activityLogs` — Manual steps, distance, duration, notes.
16. `sleepRecords` — Sleep start, wake-up time, calculated duration, quality, notes.
17. `skincareRoutines` — AM/PM routines, product inventory, skin reaction notes.
18. `menstrualRecords` — Private optional period dates, symptoms, notes.

### Study & Career (The Academy)
19. `studySubjects` — Courses, topics, academic priority, notes.
20. `studySessions` — Pomodoro/stopwatch/custom timer logs linked to subjects.
21. `academicDeadlines` — Exams, assignments, submissions, status.
22. `projects` — Multi-milestone personal/academic projects with deliverables.
23. `certificates` — Completed courses, providers, dates, skills, links.

### Reading (The Athenaeum)
24. `readingBooks` — Shelves (`want`, `reading`, `finished`, `paused`, `abandoned`), pages, quotes, ratings, reviews.
25. `readingSessions` — Daily pages read without punitive streak loss.

### Finance (The Treasury)
26. `financeTransactions` — Income/expense entries, category, optional payment method, recurring flag, currency (`INR` default).
27. `budgets` — Monthly category limits.
28. `savingsGoals` — Named savings goals, target amounts, synced saved amounts, deadlines.
29. `treasuryConfig` — User daily spending budget, monthly spending budget, monthly savings target, income tracking toggle, custom categories.
30. `savingsContributions` — Explicit savings deposits tracked independently of spending budgets.

### RPG & Affirmations (The Guild & Daily Constellation)
29. `quests` — Daily, weekly, monthly, academic, fitness, personal, long-term quests & subtasks.
30. `sideQuestHistory` — Completed/skipped/saved side quests to prevent repetition and respect user constraints.
31. `xpHistory` — Auditable log of XP earned (never for weight loss or restriction).
32. `masteryPaths` — Physical, Intellectual, Creative, Personal, and custom mastery paths/skills.
33. `achievements` — Unlockable milestones across all realms.
34. `rewards` — User-defined Reward Vault items with XP cost and redemption history.
35. `affirmations` — Built-in & custom affirmations, favourites, and evening reflection history.
