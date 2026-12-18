import type { ActivityLog, HydrationLog, SchedulePreferences, UserProfile } from '../types/models';

export interface HydrationDaySummary {
  dateKey: string;
  targetMl: number;
  totalMl: number;
  remainingMl: number;
  percentCompleted: number;
  goalReached: boolean;
  entries: HydrationLog[];
}

export interface HydrationWeekPoint {
  dateKey: string;
  weekdayLabel: string;
  totalMl: number;
  targetMl: number;
  percent: number;
}

export interface StepsDaySummary {
  dateKey: string;
  targetSteps: number;
  totalSteps: number;
  remainingSteps: number;
  percentCompleted: number;
  goalReached: boolean;
  entries: ActivityLog[];
}

export interface StepsTrendPoint {
  dateKey: string;
  label: string;
  steps: number;
  targetSteps: number;
  percent: number;
}

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeHydrationSummary(
  entries: HydrationLog[],
  targetMl: number,
  dateKey: string
): HydrationDaySummary {
  const safeTarget = Math.max(250, Math.round(targetMl));
  const dayEntries = entries
    .filter((e) => e.date === dateKey)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const totalMl = dayEntries.reduce((sum, e) => sum + e.amountMl, 0);
  const remainingMl = Math.max(0, safeTarget - totalMl);
  const percentCompleted = Math.min(100, Math.round((totalMl / safeTarget) * 100));

  return {
    dateKey,
    targetMl: safeTarget,
    totalMl,
    remainingMl,
    percentCompleted,
    goalReached: totalMl >= safeTarget,
    entries: dayEntries,
  };
}

export function computeWeeklyHydration(
  allLogs: HydrationLog[],
  targetMl: number,
  anchorDate: Date = new Date()
): HydrationWeekPoint[] {
  return computeHydrationTrend(allLogs, targetMl, 7, anchorDate);
}

export function computeMonthlyHydration(
  allLogs: HydrationLog[],
  targetMl: number,
  anchorDate: Date = new Date()
): HydrationWeekPoint[] {
  return computeHydrationTrend(allLogs, targetMl, 30, anchorDate);
}

function computeHydrationTrend(
  allLogs: HydrationLog[],
  targetMl: number,
  days: number,
  anchorDate: Date
): HydrationWeekPoint[] {
  const safeTarget = Math.max(250, Math.round(targetMl));
  const totalsByDate = new Map<string, number>();
  for (const log of allLogs) {
    totalsByDate.set(log.date, (totalsByDate.get(log.date) ?? 0) + log.amountMl);
  }

  const points: HydrationWeekPoint[] = [];
  for (let offset = -(days - 1); offset <= 0; offset += 1) {
    const d = new Date(anchorDate);
    d.setDate(anchorDate.getDate() + offset);
    const dateKey = toLocalDateKey(d);
    const totalMl = totalsByDate.get(dateKey) ?? 0;
    const weekdayLabel =
      days <= 7
        ? d.toLocaleDateString('en-US', { weekday: 'short' })
        : `${d.getMonth() + 1}/${d.getDate()}`;
    points.push({
      dateKey,
      weekdayLabel,
      totalMl,
      targetMl: safeTarget,
      percent: Math.min(100, Math.round((totalMl / safeTarget) * 100)),
    });
  }
  return points;
}

export function computeStepsSummary(
  entries: ActivityLog[],
  targetSteps: number,
  dateKey: string
): StepsDaySummary {
  const safeTarget = Math.max(500, Math.round(targetSteps));
  const dayEntries = entries
    .filter((e) => e.date === dateKey && e.steps > 0)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const totalSteps = dayEntries.reduce((sum, e) => sum + e.steps, 0);
  const remainingSteps = Math.max(0, safeTarget - totalSteps);
  const percentCompleted = Math.min(100, Math.round((totalSteps / safeTarget) * 100));

  return {
    dateKey,
    targetSteps: safeTarget,
    totalSteps,
    remainingSteps,
    percentCompleted,
    goalReached: totalSteps >= safeTarget,
    entries: dayEntries,
  };
}

export function computeStepsTrend(
  allLogs: ActivityLog[],
  targetSteps: number,
  days: 7 | 30,
  anchorDate: Date = new Date()
): StepsTrendPoint[] {
  const safeTarget = Math.max(500, Math.round(targetSteps));
  const totalsByDate = new Map<string, number>();
  for (const log of allLogs) {
    if (log.steps > 0) {
      totalsByDate.set(log.date, (totalsByDate.get(log.date) ?? 0) + log.steps);
    }
  }

  const points: StepsTrendPoint[] = [];
  for (let offset = -(days - 1); offset <= 0; offset += 1) {
    const d = new Date(anchorDate);
    d.setDate(anchorDate.getDate() + offset);
    const dateKey = toLocalDateKey(d);
    const steps = totalsByDate.get(dateKey) ?? 0;
    const label =
      days <= 7
        ? d.toLocaleDateString('en-US', { weekday: 'short' })
        : `${d.getMonth() + 1}/${d.getDate()}`;
    points.push({
      dateKey,
      label,
      steps,
      targetSteps: safeTarget,
      percent: Math.min(100, Math.round((steps / safeTarget) * 100)),
    });
  }
  return points;
}

export function xpForLevel(level: number): number {
  return 100 + Math.max(0, level - 1) * 50;
}

export function getSpendableXp(profile: UserProfile): number {
  return Math.max(0, profile.totalXp - (profile.spentXp ?? 0));
}

export interface SideQuestTemplate {
  id: string;
  title: string;
  description: string;
  category:
    | 'Curious'
    | 'Creative'
    | 'Explorer'
    | 'Sanctuary'
    | 'Little Life'
    | 'Intellectual'
    | 'Rest & Reflection'
    | 'Social';
  durationMin: number;
  indoor: boolean;
  requiresDaylight: boolean;
  requiredEquipment?: string;
  xpReward: number;
}

export const SIDE_QUEST_LIBRARY: SideQuestTemplate[] = [
  {
    id: 'sq_curious_constellation',
    title: 'Trace One Unfamiliar Constellation',
    description: 'Read about a constellation visible in this season and note the myth behind its name.',
    category: 'Curious',
    durationMin: 10,
    indoor: true,
    requiresDaylight: false,
    xpReward: 20,
  },
  {
    id: 'sq_curious_etymology',
    title: 'Word Origin Expedition',
    description: 'Pick one word you love and look up its etymology across centuries.',
    category: 'Curious',
    durationMin: 5,
    indoor: true,
    requiresDaylight: false,
    xpReward: 15,
  },
  {
    id: 'sq_curious_puzzle',
    title: 'Solve a Quiet Logic Puzzle',
    description: 'Spend 10 unhurried minutes on a riddle, chess puzzle, or logic grid.',
    category: 'Curious',
    durationMin: 10,
    indoor: true,
    requiresDaylight: false,
    xpReward: 20,
  },
  {
    id: 'sq_curious_science',
    title: 'Micro-Discovery Note',
    description: 'Learn one surprising scientific phenomenon and summarise it in two sentences.',
    category: 'Curious',
    durationMin: 10,
    indoor: true,
    requiresDaylight: false,
    xpReward: 20,
  },
  {
    id: 'sq_creative_sketch',
    title: 'Five-Minute Margin Sketch',
    description: 'Sketch a mug, crescent moon, leaf, or window frame without worrying about neatness.',
    category: 'Creative',
    durationMin: 5,
    indoor: true,
    requiresDaylight: false,
    xpReward: 15,
  },
  {
    id: 'sq_creative_poem',
    title: 'Four-Line Midnight Haiku or Verse',
    description: 'Write four quiet lines capturing how tonight or today feels.',
    category: 'Creative',
    durationMin: 10,
    indoor: true,
    requiresDaylight: false,
    xpReward: 20,
  },
  {
    id: 'sq_creative_bookmark',
    title: 'Craft a Paper Bookmark',
    description: 'Cut a strip of paper or card and decorate a handmade bookmark for your current book.',
    category: 'Creative',
    durationMin: 15,
    indoor: true,
    requiresDaylight: false,
    xpReward: 25,
  },
  {
    id: 'sq_creative_photo',
    title: 'Shadow & Light Frame',
    description: 'Capture one atmospheric photograph of shadows, reflections, or warm light nearby.',
    category: 'Creative',
    durationMin: 10,
    indoor: true,
    requiresDaylight: false,
    xpReward: 20,
  },
  {
    id: 'sq_explorer_route',
    title: 'Alternate Campus Path',
    description: 'Walk a slightly different daylight path across campus and notice one detail you missed before.',
    category: 'Explorer',
    durationMin: 15,
    indoor: false,
    requiresDaylight: true,
    xpReward: 25,
  },
  {
    id: 'sq_explorer_arch',
    title: 'Architecture Detail Hunt',
    description: 'Find an interesting archway, tree canopy, or stone detail on campus during daylight.',
    category: 'Explorer',
    durationMin: 15,
    indoor: false,
    requiresDaylight: true,
    xpReward: 25,
  },
  {
    id: 'sq_explorer_bench',
    title: 'Discover a Quiet Reading Corner',
    description: 'Locate a calm courtyard bench or library alcove to bookmark for future study breaks.',
    category: 'Explorer',
    durationMin: 20,
    indoor: false,
    requiresDaylight: true,
    xpReward: 25,
  },
  {
    id: 'sq_sanctuary_stretch',
    title: 'Five-Minute Neck & Shoulder Unwind',
    description: 'Release desk tension with gentle neck rolls, chest openers, and slow breathing.',
    category: 'Sanctuary',
    durationMin: 5,
    indoor: true,
    requiresDaylight: false,
    xpReward: 15,
  },
  {
    id: 'sq_sanctuary_desk',
    title: 'Clear One Square Foot of Desk',
    description: 'Tidy just your immediate study surface and refill your water glass.',
    category: 'Sanctuary',
    durationMin: 10,
    indoor: true,
    requiresDaylight: false,
    xpReward: 20,
  },
  {
    id: 'sq_sanctuary_mat',
    title: 'Ten-Minute Mat Mobility Flow',
    description: 'Unroll your mat for gentle hip, spine, and hamstring mobility.',
    category: 'Sanctuary',
    durationMin: 10,
    indoor: true,
    requiresDaylight: false,
    requiredEquipment: 'Yoga mat',
    xpReward: 20,
  },
  {
    id: 'sq_sanctuary_tea',
    title: 'Warm Drink Without Screens',
    description: 'Enjoy tea, water, or coffee for ten quiet minutes without checking notifications.',
    category: 'Sanctuary',
    durationMin: 10,
    indoor: true,
    requiresDaylight: false,
    xpReward: 20,
  },
  {
    id: 'sq_life_playlist',
    title: 'Curate a 5-Song Mood Playlist',
    description: 'Assemble five tracks that match rain, study, or late-evening calm.',
    category: 'Little Life',
    durationMin: 10,
    indoor: true,
    requiresDaylight: false,
    xpReward: 20,
  },
  {
    id: 'sq_life_letter',
    title: 'Note to Future Self',
    description: 'Write a short encouraging note for yourself to revisit at the end of the month.',
    category: 'Little Life',
    durationMin: 10,
    indoor: true,
    requiresDaylight: false,
    xpReward: 20,
  },
  {
    id: 'sq_life_photos',
    title: 'Archive Ten Favourite Photos',
    description: 'Delete blurry duplicates from today and favourite your best memories.',
    category: 'Little Life',
    durationMin: 10,
    indoor: true,
    requiresDaylight: false,
    xpReward: 15,
  },
  {
    id: 'sq_intellectual_essay',
    title: 'Read One Thoughtful Longform Essay',
    description: 'Read a short essay outside your coursework purely out of curiosity.',
    category: 'Intellectual',
    durationMin: 20,
    indoor: true,
    requiresDaylight: false,
    xpReward: 25,
  },
  {
    id: 'sq_intellectual_lecture',
    title: 'Watch a 15-Minute Lecture',
    description: 'Explore a topic from art history, astronomy, or philosophy for 15 minutes.',
    category: 'Intellectual',
    durationMin: 15,
    indoor: true,
    requiresDaylight: false,
    xpReward: 25,
  },
  {
    id: 'sq_rest_offline',
    title: 'Twenty-Minute Quiet Unplug',
    description: 'Set your phone aside for 20 minutes and let your mind wander peacefully.',
    category: 'Rest & Reflection',
    durationMin: 20,
    indoor: true,
    requiresDaylight: false,
    xpReward: 25,
  },
  {
    id: 'sq_rest_pleasure',
    title: 'Read Fiction Strictly for Pleasure',
    description: 'Read ten pages of anything purely because you enjoy it.',
    category: 'Rest & Reflection',
    durationMin: 15,
    indoor: true,
    requiresDaylight: false,
    xpReward: 20,
  },
  {
    id: 'sq_rest_breath',
    title: 'Five-Minute Stillness Break',
    description: 'Close your eyes, breathe slowly, and count ten unhurried breaths.',
    category: 'Rest & Reflection',
    durationMin: 5,
    indoor: true,
    requiresDaylight: false,
    xpReward: 15,
  },
  {
    id: 'sq_social_note',
    title: 'Optional Kind Check-In',
    description: 'Send a warm message or meme to a friend or family member when you feel like it.',
    category: 'Social',
    durationMin: 5,
    indoor: true,
    requiresDaylight: false,
    xpReward: 15,
  },
];

export function isPastCurfew(schedule: SchedulePreferences, now: Date = new Date()): boolean {
  if (!schedule.curfewEnabled || !schedule.curfewTime) return false;
  const [hStr, mStr] = schedule.curfewTime.split(':');
  const curfewMinutes = (Number(hStr) || 19) * 60 + (Number(mStr) || 0);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  return currentMinutes >= curfewMinutes;
}

export function filterSideQuestsForSchedule(options: {
  schedule: SchedulePreferences;
  now?: Date;
  categoryFilter?: string;
  maxDurationMin?: number;
  indoorOnly?: boolean;
  includeSocial?: boolean;
}): SideQuestTemplate[] {
  const pastCurfew = isPastCurfew(options.schedule, options.now);
  const equipmentSet = new Set(
    (options.schedule.availableEquipment ?? []).map((e) => e.toLowerCase())
  );

  return SIDE_QUEST_LIBRARY.filter((q) => {
    if (!options.includeSocial && q.category === 'Social') return false;
    if (options.categoryFilter && options.categoryFilter !== 'ALL' && q.category !== options.categoryFilter) {
      return false;
    }
    if (options.maxDurationMin && q.durationMin > options.maxDurationMin) return false;
    if (options.indoorOnly && !q.indoor) return false;
    if (pastCurfew && (!q.indoor || q.requiresDaylight)) return false;
    if (q.requiredEquipment && !equipmentSet.has(q.requiredEquipment.toLowerCase())) {
      return false;
    }
    return true;
  });
}
