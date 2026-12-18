import type { BudgetItem, FinanceTransaction, SavingsContribution, SavingsGoal } from '../types/models';

export const DEFAULT_EXPENSE_CATEGORIES = [
  'Food & Eating Out',
  'Transport',
  'Personal Care',
  'Shopping & Entertainment',
  'College & Miscellaneous',
  'Emergency / Buffer',
  'Food',
  'Drinks',
  'Books',
  'Health',
  'Other',
] as const;

export const STARTER_MONTHLY_CATEGORY_PLAN = [
  { category: 'Food & Eating Out', amount: 3500 },
  { category: 'Transport', amount: 1000 },
  { category: 'Personal Care', amount: 1000 },
  { category: 'Shopping & Entertainment', amount: 1000 },
  { category: 'College & Miscellaneous', amount: 1000 },
  { category: 'Emergency / Buffer', amount: 1500 },
] as const;

export function isSavingsTransferCategory(category: string): boolean {
  const norm = category.trim().toLowerCase();
  return norm === 'savings' || norm === 'savings transfer';
}

export function scaleStarterCategoryPlan(
  monthlyBudget: number,
  savingsTarget: number
): Array<{ category: string; limitAmount: number }> {
  const spendable = Math.max(0, roundMoney(monthlyBudget) - Math.max(0, roundMoney(savingsTarget)));
  if (spendable <= 0) {
    return STARTER_MONTHLY_CATEGORY_PLAN.map((item) => ({
      category: item.category,
      limitAmount: 0,
    }));
  }
  const baseSpendable = 9000;
  const scaled = STARTER_MONTHLY_CATEGORY_PLAN.map((item, idx, arr) => {
    if (idx === arr.length - 1) return { category: item.category, limitAmount: 0 };
    const ratio = item.amount / baseSpendable;
    return {
      category: item.category,
      limitAmount: Math.max(0, Math.round((spendable * ratio) / 50) * 50),
    };
  });
  const allocatedSoFar = scaled.slice(0, -1).reduce((s, x) => s + x.limitAmount, 0);
  scaled[scaled.length - 1].limitAmount = Math.max(0, roundMoney(spendable - allocatedSoFar));
  return scaled;
}

export const DEFAULT_INCOME_CATEGORIES = [
  'Allowance',
  'Stipend',
  'Salary',
  'Freelance',
  'Gift',
  'Other Income',
] as const;

export const PAYMENT_METHODS = [
  'UPI',
  'Cash',
  'Debit Card',
  'Credit Card',
  'Bank Transfer',
  'Other',
] as const;

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(dateKey: string): string {
  return dateKey.slice(0, 7);
}

export function getDaysInMonth(monthKey: string): number {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  if (!year || !month) return 30;
  return new Date(year, month, 0).getDate();
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr) || new Date().getFullYear();
  const month = (Number(mStr) || 1) - 1;
  const shifted = new Date(year, month + deltaMonths, 1);
  const y = shifted.getFullYear();
  const m = String(shifted.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  if (!year || !month) return monthKey;
  return new Date(year, month - 1, 1).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });
}

export function formatCurrency(amount: number, currency = 'INR'): string {
  const safe = roundMoney(amount);
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  const hasFraction = Math.abs(safe % 1) > 0.001;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: 2,
    }).format(safe);
  } catch {
    return `${currency} ${safe.toFixed(hasFraction ? 2 : 0)}`;
  }
}

export interface DailyBudgetSummary {
  dateKey: string;
  dailyBudget: number;
  spentToday: number;
  remainingToday: number;
  percentUsed: number;
  isExceeded: boolean;
  exceededBy: number;
}

export function computeDailyBudgetSummary(
  transactions: FinanceTransaction[],
  dailyBudget: number,
  dateKey: string
): DailyBudgetSummary {
  const safeBudget = Math.max(0, roundMoney(dailyBudget));
  const spentToday = roundMoney(
    transactions
      .filter((t) => t.type === 'expense' && t.date === dateKey && !isSavingsTransferCategory(t.category))
      .reduce((sum, t) => sum + t.amount, 0)
  );
  const remainingToday = roundMoney(safeBudget - spentToday);
  const isExceeded = remainingToday < 0;
  const exceededBy = isExceeded ? roundMoney(Math.abs(remainingToday)) : 0;
  const percentUsed =
    safeBudget > 0 ? Math.round((spentToday / safeBudget) * 100) : spentToday > 0 ? 100 : 0;

  return {
    dateKey,
    dailyBudget: safeBudget,
    spentToday,
    remainingToday,
    percentUsed,
    isExceeded,
    exceededBy,
  };
}

export interface CategoryBreakdownItem {
  category: string;
  amount: number;
  percent: number;
}

export interface MonthlyBudgetSummary {
  monthKey: string;
  monthlyBudget: number;
  totalSpent: number;
  totalIncome: number;
  netBalance: number;
  remainingBudget: number;
  percentUsed: number;
  isExceeded: boolean;
  exceededBy: number;
  dailyAverage: number;
  activeDaysCount: number;
  byCategory: CategoryBreakdownItem[];
}

export function computeMonthlyBudgetSummary(
  transactions: FinanceTransaction[],
  monthlyBudget: number,
  monthKey: string,
  todayKey: string = getLocalDateKey()
): MonthlyBudgetSummary {
  const safeBudget = Math.max(0, roundMoney(monthlyBudget));
  const monthTx = transactions.filter((t) => getMonthKey(t.date) === monthKey);

  const expenses = monthTx.filter((t) => t.type === 'expense' && !isSavingsTransferCategory(t.category));
  const incomes = monthTx.filter((t) => t.type === 'income');

  const totalSpent = roundMoney(expenses.reduce((sum, t) => sum + t.amount, 0));
  const totalIncome = roundMoney(incomes.reduce((sum, t) => sum + t.amount, 0));
  const netBalance = roundMoney(totalIncome - totalSpent);
  const remainingBudget = roundMoney(safeBudget - totalSpent);
  const isExceeded = remainingBudget < 0;
  const exceededBy = isExceeded ? roundMoney(Math.abs(remainingBudget)) : 0;
  const percentUsed =
    safeBudget > 0 ? Math.round((totalSpent / safeBudget) * 100) : totalSpent > 0 ? 100 : 0;

  // Elapsed days for daily average: if current month, divide by today's day-of-month;
  // if past month, divide by total days in that month; if future month, divide by 1.
  const currentMonthKey = getMonthKey(todayKey);
  let elapsedDays = getDaysInMonth(monthKey);
  if (monthKey === currentMonthKey) {
    elapsedDays = Math.max(1, Number(todayKey.slice(8, 10)) || 1);
  } else if (monthKey > currentMonthKey) {
    elapsedDays = 1;
  }

  const dailyAverage = totalSpent > 0 ? roundMoney(totalSpent / elapsedDays) : 0;

  const categoryTotals = new Map<string, number>();
  for (const tx of expenses) {
    const cat = tx.category || 'Other';
    categoryTotals.set(cat, roundMoney((categoryTotals.get(cat) ?? 0) + tx.amount));
  }

  const byCategory: CategoryBreakdownItem[] = Array.from(categoryTotals.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      percent: totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    monthKey,
    monthlyBudget: safeBudget,
    totalSpent,
    totalIncome,
    netBalance,
    remainingBudget,
    percentUsed,
    isExceeded,
    exceededBy,
    dailyAverage,
    activeDaysCount: elapsedDays,
    byCategory,
  };
}

export interface DailySeriesPoint {
  day: number;
  dateKey: string;
  spent: number;
}

export function computeDailySeriesForMonth(
  transactions: FinanceTransaction[],
  monthKey: string
): DailySeriesPoint[] {
  const days = getDaysInMonth(monthKey);
  const dailyTotals = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type === 'expense' && getMonthKey(tx.date) === monthKey) {
      dailyTotals.set(tx.date, roundMoney((dailyTotals.get(tx.date) ?? 0) + tx.amount));
    }
  }

  const series: DailySeriesPoint[] = [];
  for (let day = 1; day <= days; day += 1) {
    const dateKey = `${monthKey}-${String(day).padStart(2, '0')}`;
    series.push({
      day,
      dateKey,
      spent: dailyTotals.get(dateKey) ?? 0,
    });
  }
  return series;
}

export interface MonthlyHistoryPoint {
  monthKey: string;
  label: string;
  spent: number;
  income: number;
}

export function computeMonthlyHistory(
  transactions: FinanceTransaction[],
  anchorMonthKey: string,
  count = 6
): MonthlyHistoryPoint[] {
  const points: MonthlyHistoryPoint[] = [];
  for (let offset = -(count - 1); offset <= 0; offset += 1) {
    const mk = shiftMonthKey(anchorMonthKey, offset);
    const monthTx = transactions.filter((t) => getMonthKey(t.date) === mk);
    const spent = roundMoney(
      monthTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
    );
    const income = roundMoney(
      monthTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
    );
    points.push({
      monthKey: mk,
      label: formatMonthLabel(mk),
      spent,
      income,
    });
  }
  return points;
}

export interface MonthComparison {
  currentMonthKey: string;
  previousMonthKey: string;
  currentSpent: number;
  previousSpent: number;
  deltaAmount: number;
  deltaPercent: number | null;
}

export function computeMonthOverMonthComparison(
  transactions: FinanceTransaction[],
  monthKey: string
): MonthComparison {
  const prevKey = shiftMonthKey(monthKey, -1);
  const currentSpent = roundMoney(
    transactions
      .filter((t) => t.type === 'expense' && getMonthKey(t.date) === monthKey)
      .reduce((s, t) => s + t.amount, 0)
  );
  const previousSpent = roundMoney(
    transactions
      .filter((t) => t.type === 'expense' && getMonthKey(t.date) === prevKey)
      .reduce((s, t) => s + t.amount, 0)
  );
  const deltaAmount = roundMoney(currentSpent - previousSpent);
  const deltaPercent =
    previousSpent > 0 ? Math.round((deltaAmount / previousSpent) * 100) : null;

  return {
    currentMonthKey: monthKey,
    previousMonthKey: prevKey,
    currentSpent,
    previousSpent,
    deltaAmount,
    deltaPercent,
  };
}

export interface GoalProgressSummary {
  goal: SavingsGoal;
  savedAmount: number;
  remainingAmount: number;
  percentCompleted: number;
}

export interface MonthlySavingsHistoryPoint {
  monthKey: string;
  label: string;
  saved: number;
}

export interface SavingsSummary {
  monthKey: string;
  monthlyTarget: number;
  savedThisMonth: number;
  remainingThisMonth: number;
  percentCompleted: number;
  totalSavedAllTime: number;
  goalSummaries: GoalProgressSummary[];
  monthlyHistory: MonthlySavingsHistoryPoint[];
}

/**
 * Computes savings strictly from explicit SavingsContribution records.
 * Never classifies unspent daily/monthly spending budget as saved money.
 */
export function computeSavingsSummary(
  goals: SavingsGoal[],
  contributions: SavingsContribution[],
  monthlySavingsTarget: number,
  monthKey: string,
  historyMonths = 6
): SavingsSummary {
  const safeTarget = Math.max(0, roundMoney(monthlySavingsTarget));

  const savedThisMonth = roundMoney(
    contributions
      .filter((c) => getMonthKey(c.date) === monthKey)
      .reduce((s, c) => s + c.amount, 0)
  );
  const remainingThisMonth = roundMoney(Math.max(0, safeTarget - savedThisMonth));
  const percentCompleted =
    safeTarget > 0 ? Math.min(100, Math.round((savedThisMonth / safeTarget) * 100)) : 0;

  const totalSavedAllTime = roundMoney(contributions.reduce((s, c) => s + c.amount, 0));

  const goalTotals = new Map<string, number>();
  for (const c of contributions) {
    goalTotals.set(c.goalId, roundMoney((goalTotals.get(c.goalId) ?? 0) + c.amount));
  }

  const goalSummaries: GoalProgressSummary[] = goals.map((goal) => {
    const savedAmount = goalTotals.get(goal.id) ?? 0;
    const target = Math.max(0, roundMoney(goal.targetAmount));
    const remainingAmount = roundMoney(Math.max(0, target - savedAmount));
    const goalPercent =
      target > 0 ? Math.min(100, Math.round((savedAmount / target) * 100)) : 0;
    return {
      goal,
      savedAmount,
      remainingAmount,
      percentCompleted: goalPercent,
    };
  });

  const monthlyHistory: MonthlySavingsHistoryPoint[] = [];
  for (let offset = -(historyMonths - 1); offset <= 0; offset += 1) {
    const mk = shiftMonthKey(monthKey, offset);
    const saved = roundMoney(
      contributions
        .filter((c) => getMonthKey(c.date) === mk)
        .reduce((s, c) => s + c.amount, 0)
    );
    monthlyHistory.push({
      monthKey: mk,
      label: formatMonthLabel(mk),
      saved,
    });
  }

  return {
    monthKey,
    monthlyTarget: safeTarget,
    savedThisMonth,
    remainingThisMonth,
    percentCompleted,
    totalSavedAllTime,
    goalSummaries,
    monthlyHistory,
  };
}

export function detectPotentialDuplicate(
  transactions: FinanceTransaction[],
  candidate: {
    type: 'income' | 'expense';
    amount: number;
    category: string;
    description: string;
    date: string;
    excludeId?: string;
  }
): FinanceTransaction | undefined {
  const normDesc = candidate.description.trim().toLowerCase();
  const normAmount = roundMoney(candidate.amount);
  return transactions.find((tx) => {
    if (candidate.excludeId && tx.id === candidate.excludeId) return false;
    const txDesc = (tx.description ?? tx.title).trim().toLowerCase();
    return (
      tx.type === candidate.type &&
      tx.date === candidate.date &&
      tx.category === candidate.category &&
      roundMoney(tx.amount) === normAmount &&
      txDesc === normDesc
    );
  });
}

export interface CategoryBudgetStatus {
  id: string;
  category: string;
  limitAmount: number;
  spent: number;
  remaining: number;
  percentUsed: number;
  isExceeded: boolean;
  exceededBy: number;
}

export function computeCategoryBudgetProgress(
  transactions: FinanceTransaction[],
  budgets: BudgetItem[],
  monthKey: string
): CategoryBudgetStatus[] {
  const spentByCategory = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type !== 'expense' || getMonthKey(tx.date) !== monthKey || isSavingsTransferCategory(tx.category)) continue;
    spentByCategory.set(tx.category, roundMoney((spentByCategory.get(tx.category) ?? 0) + tx.amount));
  }

  return budgets
    .filter((b) => b.month === monthKey)
    .map((b) => {
      const limitAmount = Math.max(0, roundMoney(b.limitAmount));
      const spent = spentByCategory.get(b.category) ?? 0;
      const remaining = roundMoney(limitAmount - spent);
      const isExceeded = remaining < 0;
      const exceededBy = isExceeded ? roundMoney(Math.abs(remaining)) : 0;
      const percentUsed =
        limitAmount > 0 ? Math.round((spent / limitAmount) * 100) : spent > 0 ? 100 : 0;
      return {
        id: b.id,
        category: b.category,
        limitAmount,
        spent,
        remaining,
        percentUsed,
        isExceeded,
        exceededBy,
      };
    })
    .sort((a, b) => b.percentUsed - a.percentUsed || a.category.localeCompare(b.category));
}

export interface SavingsFirstSummary {
  totalMonthlyBudget: number;
  savingsReserved: number;
  rolloverAmount: number;
  spendableBudget: number;
  actualSpent: number;
  remainingSpendable: number;
  percentSpendableUsed: number;
  isSpendableExceeded: boolean;
  spendableExceededBy: number;
  suggestedDailySpendable: number;
  savedThisMonth: number;
  savingsRemaining: number;
}

/**
 * Savings-first planning math:
 * Sets aside the savings target upfront before computing spendable monthly allowance,
 * never counting savings contributions as expenses, and optionally rolling over prior unused spendable funds.
 */
export function computeSavingsFirstSummary(options: {
  transactions: FinanceTransaction[];
  contributions: SavingsContribution[];
  totalMonthlyBudget: number;
  savingsReserved: number;
  monthKey: string;
  todayKey?: string;
  rolloverEnabled?: boolean;
}): SavingsFirstSummary {
  const totalBudget = Math.max(0, roundMoney(options.totalMonthlyBudget));
  const savingsReserved = Math.min(totalBudget, Math.max(0, roundMoney(options.savingsReserved)));
  const baseSpendable = roundMoney(Math.max(0, totalBudget - savingsReserved));

  let rolloverAmount = 0;
  if (options.rolloverEnabled) {
    const prevMonth = shiftMonthKey(options.monthKey, -1);
    const prevSpent = roundMoney(
      options.transactions
        .filter(
          (t) =>
            t.type === 'expense' &&
            getMonthKey(t.date) === prevMonth &&
            !isSavingsTransferCategory(t.category)
        )
        .reduce((sum, t) => sum + t.amount, 0)
    );
    const hasPrevActivity = options.transactions.some((t) => getMonthKey(t.date) === prevMonth);
    if (hasPrevActivity) {
      rolloverAmount = roundMoney(Math.max(0, baseSpendable - prevSpent));
    }
  }

  const spendableBudget = roundMoney(baseSpendable + rolloverAmount);
  const actualSpent = roundMoney(
    options.transactions
      .filter(
        (t) =>
          t.type === 'expense' &&
          getMonthKey(t.date) === options.monthKey &&
          !isSavingsTransferCategory(t.category)
      )
      .reduce((sum, t) => sum + t.amount, 0)
  );
  const remainingSpendable = roundMoney(spendableBudget - actualSpent);
  const isSpendableExceeded = remainingSpendable < 0;
  const spendableExceededBy = isSpendableExceeded ? roundMoney(Math.abs(remainingSpendable)) : 0;
  const percentSpendableUsed =
    spendableBudget > 0 ? Math.round((actualSpent / spendableBudget) * 100) : actualSpent > 0 ? 100 : 0;

  const totalDays = getDaysInMonth(options.monthKey);
  const todayKey = options.todayKey ?? getLocalDateKey();
  const currentMonth = getMonthKey(todayKey);
  const daysLeft =
    options.monthKey === currentMonth
      ? Math.max(1, totalDays - (Number(todayKey.slice(8, 10)) || 1) + 1)
      : totalDays;
  const suggestedDailySpendable =
    remainingSpendable > 0 ? roundMoney(remainingSpendable / daysLeft) : 0;

  const savedThisMonth = roundMoney(
    options.contributions
      .filter((c) => getMonthKey(c.date) === options.monthKey)
      .reduce((sum, c) => sum + c.amount, 0)
  );
  const savingsRemaining = roundMoney(Math.max(0, savingsReserved - savedThisMonth));

  return {
    totalMonthlyBudget: totalBudget,
    savingsReserved,
    rolloverAmount,
    spendableBudget,
    actualSpent,
    remainingSpendable,
    percentSpendableUsed,
    isSpendableExceeded,
    spendableExceededBy,
    suggestedDailySpendable,
    savedThisMonth,
    savingsRemaining,
  };
}
