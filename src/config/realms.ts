import {
  BookOpen,
  CalendarDays,
  Coins,
  Compass,
  Feather,
  GraduationCap,
  HeartPulse,
  Shield,
  type LucideIcon,
} from 'lucide-react';
import type { RealmId } from '../types/models';

export interface RealmDefinition {
  id: RealmId;
  name: string;
  practicalLabel: string;
  route: string;
  section: 'primary' | 'rpg';
  tagline: string;
  description: string;
  icon: LucideIcon;
  accentColor: string;
}

export const REALMS: RealmDefinition[] = [
  {
    id: 'observatory',
    name: 'The Observatory',
    practicalLabel: 'Home Dashboard',
    route: '/observatory',
    section: 'primary',
    tagline: 'The gathering room beneath the stars',
    description:
      'Central overview with your Character Plate, Celestial Hydration Station, Daily Constellation affirmations, customisable Mastery Radar, live Treasury snapshot, and rearrangeable widgets.',
    icon: Compass,
    accentColor: '#F0DE8A',
  },
  {
    id: 'scriptorium',
    name: 'The Scriptorium',
    practicalLabel: 'Book Journal',
    route: '/scriptorium',
    section: 'primary',
    tagline: 'The private writing room of bound volumes',
    description:
      'Physical-style illustrated bookshelf with 3D book-opening animation, desktop two-page spread, swipeable mobile pages, rich-text autosave, and local journal lock.',
    icon: Feather,
    accentColor: '#EFE7D6',
  },
  {
    id: 'almanac',
    name: 'The Almanac',
    practicalLabel: 'Calendar & Tasks',
    route: '/almanac',
    section: 'primary',
    tagline: 'The keeper of time and daily rhythm',
    description:
      'Independent Month & Agenda calendar with desktop drag-and-drop rescheduling, tasks, and non-punitive habits.',
    icon: CalendarDays,
    accentColor: '#B8D4E8',
  },
  {
    id: 'sanctuary',
    name: 'The Sanctuary',
    practicalLabel: 'Fitness & Wellbeing',
    route: '/sanctuary',
    section: 'primary',
    tagline: 'A peaceful retreat for strength and rest',
    description:
      'Exercise library, custom workout builder, live set/rep logger, append-only body measurements, hydration, sleep, steps, skincare, and optional private cycle log.',
    icon: HeartPulse,
    accentColor: '#D8A7B8',
  },
  {
    id: 'academy',
    name: 'The Academy',
    practicalLabel: 'Study & Career',
    route: '/academy',
    section: 'primary',
    tagline: 'The scholar’s study for deep focus and craft',
    description:
      'Pomodoro, stopwatch, and custom study timers, subjects, exams/deadlines, multi-milestone projects, and certificates portfolio.',
    icon: GraduationCap,
    accentColor: '#9B86CF',
  },
  {
    id: 'athenaeum',
    name: 'The Athenaeum',
    practicalLabel: 'Reading Library',
    route: '/athenaeum',
    section: 'primary',
    tagline: 'Lantern-lit shelves for every volume you read',
    description:
      'Five reading shelves, daily page logging without streak penalties, favourite quotes, ratings, and annual reading goals.',
    icon: BookOpen,
    accentColor: '#B8D4E8',
  },
  {
    id: 'treasury',
    name: 'The Treasury',
    practicalLabel: 'Finance',
    route: '/treasury',
    section: 'primary',
    tagline: 'The celestial vault for mindful stewardship',
    description:
      'Daily spending allowance, quick expense logging, custom categories, duplicate guard, independent monthly & multi-goal savings, SVG charts, and CSV export.',
    icon: Coins,
    accentColor: '#F0DE8A',
  },
  {
    id: 'guild',
    name: 'The Guild',
    practicalLabel: 'RPG & Quests',
    route: '/guild',
    section: 'rpg',
    tagline: 'The adventurer’s headquarters inside the tavern',
    description:
      'Quest Board, curfew- & schedule-aware Side Quest Generator ("Surprise Me"), Mastery Tree, Achievement Hall, and Reward Vault.',
    icon: Shield,
    accentColor: '#9B86CF',
  },
];

export const PRIMARY_REALMS = REALMS.filter((r) => r.section === 'primary');
export const RPG_REALMS = REALMS.filter((r) => r.section === 'rpg');

export const MOBILE_PRIMARY_IDS: RealmId[] = ['observatory', 'scriptorium', 'almanac', 'guild'];

export function getRealmByRoute(pathname: string): RealmDefinition | undefined {
  return REALMS.find((r) => pathname === r.route || pathname.startsWith(`${r.route}/`));
}
