import assert from 'node:assert/strict';
import {
  computeCategoryBudgetProgress,
  computeDailyBudgetSummary,
  computeDailySeriesForMonth,
  computeMonthOverMonthComparison,
  computeMonthlyBudgetSummary,
  computeMonthlyHistory,
  computeSavingsFirstSummary,
  computeSavingsSummary,
  detectPotentialDuplicate,
  isSavingsTransferCategory,
  scaleStarterCategoryPlan,
} from '../treasuryCalculations.ts';
import type {
  BudgetItem,
  FinanceTransaction,
  SavingsContribution,
  SavingsGoal,
} from '../../types/models.ts';

function tx(partial: Partial<FinanceTransaction> & Pick<FinanceTransaction, 'id' | 'amount' | 'category' | 'date'>): FinanceTransaction {
  return {
    type: 'expense',
    currency: 'INR',
    title: partial.description ?? 'Test item',
    description: partial.description ?? 'Test item',
    recurring: false,
    notes: '',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...partial,
  };
}

// 1. Daily budget under-budget & exceeded calculations
const sampleTx: FinanceTransaction[] = [
  tx({ id: 't1', amount: 180, category: 'Food', description: 'Lunch', date: '2026-12-16' }),
  tx({ id: 't2', amount: 120, category: 'Drinks', description: 'Chai & coffee', date: '2026-12-16' }),
  tx({ id: 't3', amount: 450, category: 'Books', description: 'Astronomy Atlas', date: '2026-12-10' }),
  tx({ id: 't4', amount: 300, category: 'Transport', description: 'Metro pass', date: '2026-11-22' }),
  tx({ id: 't5', type: 'income', amount: 5000, category: 'Allowance', description: 'Monthly allowance', date: '2026-12-01' }),
];

const dailyUnder = computeDailyBudgetSummary(sampleTx, 500, '2026-12-16');
assert.equal(dailyUnder.spentToday, 300);
assert.equal(dailyUnder.remainingToday, 200);
assert.equal(dailyUnder.percentUsed, 60);
assert.equal(dailyUnder.isExceeded, false);
assert.equal(dailyUnder.exceededBy, 0);

// Exceeding daily budget
const withExtra = [
  ...sampleTx,
  tx({ id: 't6', amount: 250, category: 'Books', description: 'Pocket notebook', date: '2026-12-16' }),
];
const dailyOver = computeDailyBudgetSummary(withExtra, 500, '2026-12-16');
assert.equal(dailyOver.spentToday, 550);
assert.equal(dailyOver.remainingToday, -50);
assert.equal(dailyOver.isExceeded, true);
assert.equal(dailyOver.exceededBy, 50);

// Editing/deleting recalculation
const afterEditAndDelete = withExtra
  .filter((item) => item.id !== 't2')
  .map((item) => (item.id === 't6' ? { ...item, amount: 150 } : item));
const dailyRecalc = computeDailyBudgetSummary(afterEditAndDelete, 500, '2026-12-16');
assert.equal(dailyRecalc.spentToday, 330);
assert.equal(dailyRecalc.remainingToday, 170);
assert.equal(dailyRecalc.isExceeded, false);

// 2. Monthly budget, categories, daily average & month comparison
const monthlyDec = computeMonthlyBudgetSummary(sampleTx, 12000, '2026-12', '2026-12-16');
assert.equal(monthlyDec.totalSpent, 750);
assert.equal(monthlyDec.totalIncome, 5000);
assert.equal(monthlyDec.netBalance, 4250);
assert.equal(monthlyDec.remainingBudget, 11250);
assert.equal(monthlyDec.dailyAverage, 46.88); // 750 / 16 days elapsed
assert.equal(monthlyDec.byCategory[0].category, 'Books');
assert.equal(monthlyDec.byCategory[0].amount, 450);

const comparison = computeMonthOverMonthComparison(sampleTx, '2026-12');
assert.equal(comparison.currentSpent, 750);
assert.equal(comparison.previousSpent, 300);
assert.equal(comparison.deltaAmount, 450);
assert.equal(comparison.deltaPercent, 150);

const dailySeries = computeDailySeriesForMonth(sampleTx, '2026-12');
assert.equal(dailySeries.length, 31);
assert.equal(dailySeries.find((d) => d.dateKey === '2026-12-16')?.spent, 300);
assert.equal(dailySeries.find((d) => d.dateKey === '2026-12-10')?.spent, 450);

const history = computeMonthlyHistory(sampleTx, '2026-12', 3);
assert.equal(history.length, 3);
assert.equal(history[1].spent, 300); // 2026-11
assert.equal(history[2].spent, 750); // 2026-12

// 3. Savings strictly separate from unspent daily budget!
const goals: SavingsGoal[] = [
  {
    id: 'g1',
    title: 'Astronomy Telescope',
    targetAmount: 5000,
    currentAmount: 1200,
    currency: 'INR',
    notes: '',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
];
const contributions: SavingsContribution[] = [
  {
    id: 's1',
    goalId: 'g1',
    goalTitle: 'Astronomy Telescope',
    amount: 1200,
    date: '2026-12-16',
    month: '2026-12',
    notes: 'Stipend set aside',
    createdAt: '2026-12-16T00:00:00.000Z',
    updatedAt: '2026-12-16T00:00:00.000Z',
  },
  {
    id: 's2',
    goalId: 'general',
    goalTitle: 'General Monthly Savings',
    amount: 800,
    date: '2026-11-20',
    month: '2026-11',
    notes: '',
    createdAt: '2026-11-20T00:00:00.000Z',
    updatedAt: '2026-11-20T00:00:00.000Z',
  },
];
// Even though dailyUnder had 200 unspent today, savedThisMonth MUST remain 1200 (not 1400)!
const savSummary = computeSavingsSummary(goals, contributions, 3000, '2026-12', 3);
assert.equal(savSummary.savedThisMonth, 1200);
assert.equal(savSummary.remainingThisMonth, 1800);
assert.equal(savSummary.percentCompleted, 40);
assert.equal(savSummary.totalSavedAllTime, 2000);
assert.equal(savSummary.goalSummaries[0].savedAmount, 1200);
assert.equal(savSummary.goalSummaries[0].percentCompleted, 24);
assert.equal(savSummary.monthlyHistory[1].saved, 800);
assert.equal(savSummary.monthlyHistory[2].saved, 1200);

// 4. Duplicate detection
const dup = detectPotentialDuplicate(sampleTx, {
  type: 'expense',
  amount: 180,
  category: 'Food',
  description: '  lunch ',
  date: '2026-12-16',
});
assert.ok(dup, 'Should detect duplicate matching type, amount, category, date, and case-insensitive description');
assert.equal(dup?.id, 't1');

const notDup = detectPotentialDuplicate(sampleTx, {
  type: 'expense',
  amount: 180,
  category: 'Food',
  description: 'Dinner',
  date: '2026-12-16',
});
assert.equal(notDup, undefined);

// 5. Category budget progress (under-limit, exceeded, zero-spend, month scoping)
const categoryBudgets: BudgetItem[] = [
  {
    id: 'cb1',
    category: 'Food',
    month: '2026-12',
    limitAmount: 1000,
    currency: 'INR',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'cb2',
    category: 'Books',
    month: '2026-12',
    limitAmount: 400,
    currency: 'INR',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'cb3',
    category: 'Transport',
    month: '2026-11',
    limitAmount: 500,
    currency: 'INR',
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
  },
];

const cbDec = computeCategoryBudgetProgress(sampleTx, categoryBudgets, '2026-12');
assert.equal(cbDec.length, 2);
const booksBudget = cbDec.find((b) => b.category === 'Books');
const foodBudget = cbDec.find((b) => b.category === 'Food');
assert.ok(booksBudget);
assert.equal(booksBudget.spent, 450);
assert.equal(booksBudget.isExceeded, true);
assert.equal(booksBudget.exceededBy, 50);
assert.ok(foodBudget);
assert.equal(foodBudget.spent, 180);
assert.equal(foodBudget.remaining, 820);
assert.equal(foodBudget.isExceeded, false);

// 6. Savings-First monthly allocation, rollover & no double-counting of Savings transfers
assert.equal(isSavingsTransferCategory('Savings'), true);
assert.equal(isSavingsTransferCategory('Food & Eating Out'), false);

const txWithSavingsEntry: FinanceTransaction[] = [
  ...sampleTx,
  tx({ id: 't_sav', amount: 3000, category: 'Savings', date: '2026-12-03', title: 'Monthly Reserve' }),
];

const sfNoRollover = computeSavingsFirstSummary({
  transactions: txWithSavingsEntry,
  contributions,
  totalMonthlyBudget: 12000,
  savingsReserved: 3000,
  monthKey: '2026-12',
  todayKey: '2026-12-16',
  rolloverEnabled: false,
});
assert.equal(sfNoRollover.totalMonthlyBudget, 12000);
assert.equal(sfNoRollover.savingsReserved, 3000);
assert.equal(sfNoRollover.spendableBudget, 9000);
// 2026-12 expenses in sampleTx total 750 (180 + 120 + 450; Savings entry must be excluded!)
assert.equal(sfNoRollover.actualSpent, 750);
assert.equal(sfNoRollover.remainingSpendable, 8250);
assert.equal(sfNoRollover.rolloverAmount, 0);

const sfWithRollover = computeSavingsFirstSummary({
  transactions: txWithSavingsEntry,
  contributions,
  totalMonthlyBudget: 12000,
  savingsReserved: 3000,
  monthKey: '2026-12',
  todayKey: '2026-12-16',
  rolloverEnabled: true,
});
// Nov had 300 spent against 9000 spendable -> +8700 rollover
assert.equal(sfWithRollover.rolloverAmount, 8700);
assert.equal(sfWithRollover.spendableBudget, 17700);

const sfNoPrevActivity = computeSavingsFirstSummary({
  transactions: sampleTx,
  contributions,
  totalMonthlyBudget: 12000,
  savingsReserved: 3000,
  monthKey: '2026-10',
  todayKey: '2026-10-16',
  rolloverEnabled: true,
});
assert.equal(sfNoPrevActivity.rolloverAmount, 0);

const starter12k = scaleStarterCategoryPlan(12000, 3000);
assert.equal(starter12k.length, 6);
assert.equal(
  starter12k.reduce((sum, item) => sum + item.limitAmount, 0),
  9000
);

console.log('All Treasury calculation unit tests passed.');
