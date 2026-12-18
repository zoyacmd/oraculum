export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function isLeapYear(year: number): boolean {
  if (year % 400 === 0) return true;
  if (year % 100 === 0) return false;
  return year % 4 === 0;
}

/**
 * Returns the exact number of dated calendar days for a given year and 0-based month index (0 = Jan, 11 = Dec).
 */
export function getDaysInCalendarMonth(year: number, monthIndex0: number): number {
  const m = ((monthIndex0 % 12) + 12) % 12;
  if (m === 1) {
    return isLeapYear(year) ? 29 : 28;
  }
  if (m === 3 || m === 5 || m === 8 || m === 10) {
    return 30;
  }
  return 31;
}

export function formatDateKey(year: number, monthIndex0: number, day1: number): string {
  const mm = String(monthIndex0 + 1).padStart(2, '0');
  const dd = String(day1).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export function buildMonthDateKeys(year: number, monthIndex0: number): string[] {
  const count = getDaysInCalendarMonth(year, monthIndex0);
  const result: string[] = [];
  for (let d = 1; d <= count; d += 1) {
    result.push(formatDateKey(year, monthIndex0, d));
  }
  return result;
}

export function parseDateKeyParts(dateKey: string): { year: number; monthIndex0: number; day: number } {
  const [yStr, mStr, dStr] = dateKey.split('-');
  const year = Number(yStr) || new Date().getFullYear();
  const monthIndex0 = Math.max(0, Math.min(11, (Number(mStr) || 1) - 1));
  const day = Math.max(1, Math.min(getDaysInCalendarMonth(year, monthIndex0), Number(dStr) || 1));
  return { year, monthIndex0, day };
}

export function stepDateKey(dateKey: string, deltaDays: number): string {
  const { year, monthIndex0, day } = parseDateKeyParts(dateKey);
  const dt = new Date(year, monthIndex0, day + deltaDays);
  return formatDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
}

export function formatHumanDate(dateKey: string): string {
  const { year, monthIndex0, day } = parseDateKeyParts(dateKey);
  const dt = new Date(year, monthIndex0, day);
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Computes which month volumes (0..11) are unlocked for a journal book in a given year.
 * January (0) is always unlocked as the initial volume, and any month that already has
 * saved journal entries is automatically preserved and visible.
 */
export function computeUnlockedMonthIndices(
  year: number,
  entryDateKeys: string[],
  unlockedYearMonths: string[]
): number[] {
  const set = new Set<number>([0]);
  const yearPrefix = `${year}-`;

  for (const dk of entryDateKeys) {
    if (dk.startsWith(yearPrefix)) {
      const m = Number(dk.slice(5, 7));
      if (m >= 1 && m <= 12) set.add(m - 1);
    }
  }

  for (const ym of unlockedYearMonths) {
    if (ym.startsWith(yearPrefix)) {
      const m = Number(ym.slice(5, 7));
      if (m >= 1 && m <= 12) set.add(m - 1);
    }
  }

  return Array.from(set).sort((a, b) => a - b);
}

/**
 * Returns the next sequential month index (0..11) that has not yet been created for a year,
 * or null if all 12 monthly sections exist.
 */
export function getNextMonthToUnlock(unlockedIndices: number[]): number | null {
  const unlocked = new Set(unlockedIndices);
  for (let m = 0; m < 12; m += 1) {
    if (!unlocked.has(m)) return m;
  }
  return null;
}
