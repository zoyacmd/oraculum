import { db } from '../db';
import { createId, nowIso } from '../seed';
import { broadcastCelebration } from '../companionBridge';
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  getMonthKey,
  isSavingsTransferCategory,
  roundMoney,
  scaleStarterCategoryPlan,
} from '../treasuryCalculations';
import type {
  BudgetItem,
  FinanceTransaction,
  SavingsContribution,
  SavingsGoal,
  TreasuryConfig,
} from '../../types/models';

export function buildDefaultTreasuryConfig(): TreasuryConfig {
  const ts = nowIso();
  return {
    id: 'primary',
    dailyBudget: 500,
    monthlyBudget: 12000,
    monthlySavingsTarget: 3000,
    incomeTrackingEnabled: false,
    customExpenseCategories: [],
    customIncomeCategories: [],
    createdAt: ts,
    updatedAt: ts,
  };
}

function escapeCsvCell(value: string | number): string {
  const raw = String(value ?? '');
  if (/[",\n\r]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export const treasuryRepository = {
  async getConfig(): Promise<TreasuryConfig> {
    const existing = await db.treasuryConfig.get('primary');
    if (existing) return existing;
    const created = buildDefaultTreasuryConfig();
    await db.treasuryConfig.put(created);
    return created;
  },

  async updateConfig(
    patch: Partial<Omit<TreasuryConfig, 'id' | 'createdAt'>>
  ): Promise<TreasuryConfig> {
    const current = await this.getConfig();
    const updated: TreasuryConfig = {
      ...current,
      ...patch,
      dailyBudget:
        patch.dailyBudget !== undefined
          ? Math.max(0, roundMoney(patch.dailyBudget))
          : current.dailyBudget,
      monthlyBudget:
        patch.monthlyBudget !== undefined
          ? Math.max(0, roundMoney(patch.monthlyBudget))
          : current.monthlyBudget,
      monthlySavingsTarget:
        patch.monthlySavingsTarget !== undefined
          ? Math.max(0, roundMoney(patch.monthlySavingsTarget))
          : current.monthlySavingsTarget,
      id: 'primary',
      updatedAt: nowIso(),
    };
    await db.treasuryConfig.put(updated);
    return updated;
  },

  async addCustomCategory(
    kind: 'expense' | 'income',
    rawName: string
  ): Promise<TreasuryConfig> {
    const name = rawName.trim();
    if (!name) throw new Error('Category name cannot be empty.');

    const config = await this.getConfig();
    const presets: readonly string[] =
      kind === 'expense' ? DEFAULT_EXPENSE_CATEGORIES : DEFAULT_INCOME_CATEGORIES;
    const currentCustom =
      kind === 'expense' ? config.customExpenseCategories : config.customIncomeCategories;

    const alreadyExists = [...presets, ...currentCustom].some(
      (c) => c.toLowerCase() === name.toLowerCase()
    );
    if (alreadyExists) return config;

    return this.updateConfig(
      kind === 'expense'
        ? { customExpenseCategories: [...currentCustom, name] }
        : { customIncomeCategories: [...currentCustom, name] }
    );
  },

  async removeCustomCategory(kind: 'expense' | 'income', name: string): Promise<TreasuryConfig> {
    const config = await this.getConfig();
    if (kind === 'expense') {
      return this.updateConfig({
        customExpenseCategories: config.customExpenseCategories.filter((c) => c !== name),
      });
    }
    return this.updateConfig({
      customIncomeCategories: config.customIncomeCategories.filter((c) => c !== name),
    });
  },

  async listTransactions(): Promise<FinanceTransaction[]> {
    const rows = await db.financeTransactions.toArray();
    return rows.sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      return b.createdAt.localeCompare(a.createdAt);
    });
  },

  async addTransaction(input: {
    type: 'income' | 'expense';
    amount: number;
    currency: string;
    category: string;
    description: string;
    date: string;
    paymentMethod?: string;
    notes?: string;
    recurring?: boolean;
  }): Promise<FinanceTransaction> {
    const amount = roundMoney(input.amount);
    if (amount <= 0) throw new Error('Amount must be greater than zero.');
    const description = input.description.trim();
    if (!description) throw new Error('Description is required.');
    const category = input.category.trim() || 'Other';
    if (input.type === 'expense' && isSavingsTransferCategory(category)) {
      throw new Error(
        'Savings are tracked separately under Savings Goals so they are never double-counted as expenses.'
      );
    }

    const ts = nowIso();
    const record: FinanceTransaction = {
      id: createId('tx'),
      type: input.type,
      amount,
      currency: input.currency || 'INR',
      category,
      title: description,
      description,
      date: input.date,
      paymentMethod: input.paymentMethod?.trim() || undefined,
      recurring: Boolean(input.recurring),
      notes: input.notes?.trim() || '',
      createdAt: ts,
      updatedAt: ts,
    };
    await db.financeTransactions.put(record);
    return record;
  },

  async updateTransaction(
    id: string,
    patch: Partial<Omit<FinanceTransaction, 'id' | 'createdAt'>>
  ): Promise<FinanceTransaction> {
    const existing = await db.financeTransactions.get(id);
    if (!existing) throw new Error('Transaction not found.');

    const nextAmount =
      patch.amount !== undefined ? roundMoney(patch.amount) : existing.amount;
    if (nextAmount <= 0) throw new Error('Amount must be greater than zero.');

    const nextDescription =
      patch.description !== undefined
        ? patch.description.trim()
        : patch.title !== undefined
          ? patch.title.trim()
          : existing.description ?? existing.title;
    if (!nextDescription) throw new Error('Description is required.');

    const nextCategory =
      patch.category !== undefined ? patch.category.trim() || 'Other' : existing.category;
    const nextType = patch.type ?? existing.type;
    if (nextType === 'expense' && isSavingsTransferCategory(nextCategory)) {
      throw new Error(
        'Savings are tracked separately under Savings Goals so they are never double-counted as expenses.'
      );
    }

    const updated: FinanceTransaction = {
      ...existing,
      ...patch,
      amount: nextAmount,
      title: nextDescription,
      description: nextDescription,
      category: nextCategory,
      notes: patch.notes !== undefined ? patch.notes.trim() : existing.notes,
      paymentMethod:
        patch.paymentMethod !== undefined
          ? patch.paymentMethod.trim() || undefined
          : existing.paymentMethod,
      updatedAt: nowIso(),
    };
    await db.financeTransactions.put(updated);
    return updated;
  },

  async deleteTransaction(id: string): Promise<void> {
    await db.financeTransactions.delete(id);
  },

  async listSavingsGoals(): Promise<SavingsGoal[]> {
    const rows = await db.savingsGoals.toArray();
    return rows.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },

  async addSavingsGoal(input: {
    title: string;
    targetAmount: number;
    currency: string;
    deadline?: string;
    notes?: string;
  }): Promise<SavingsGoal> {
    const title = input.title.trim();
    if (!title) throw new Error('Savings goal name is required.');
    const targetAmount = roundMoney(input.targetAmount);
    if (targetAmount <= 0) throw new Error('Target amount must be greater than zero.');

    const ts = nowIso();
    const goal: SavingsGoal = {
      id: createId('goal'),
      title,
      targetAmount,
      currentAmount: 0,
      currency: input.currency || 'INR',
      deadline: input.deadline || undefined,
      notes: input.notes?.trim() || '',
      createdAt: ts,
      updatedAt: ts,
    };
    await db.savingsGoals.put(goal);
    return goal;
  },

  async updateSavingsGoal(
    id: string,
    patch: Partial<Omit<SavingsGoal, 'id' | 'createdAt'>>
  ): Promise<SavingsGoal> {
    const existing = await db.savingsGoals.get(id);
    if (!existing) throw new Error('Savings goal not found.');

    const nextTarget =
      patch.targetAmount !== undefined ? roundMoney(patch.targetAmount) : existing.targetAmount;
    if (nextTarget <= 0) throw new Error('Target amount must be greater than zero.');

    const nextTitle = patch.title !== undefined ? patch.title.trim() : existing.title;
    if (!nextTitle) throw new Error('Savings goal name is required.');

    const updated: SavingsGoal = {
      ...existing,
      ...patch,
      title: nextTitle,
      targetAmount: nextTarget,
      notes: patch.notes !== undefined ? patch.notes.trim() : existing.notes,
      updatedAt: nowIso(),
    };

    await db.transaction('rw', [db.savingsGoals, db.savingsContributions], async () => {
      await db.savingsGoals.put(updated);
      if (nextTitle !== existing.title) {
        await db.savingsContributions
          .where('goalId')
          .equals(id)
          .modify({ goalTitle: nextTitle, updatedAt: nowIso() });
      }
    });
    return updated;
  },

  async deleteSavingsGoal(id: string): Promise<void> {
    await db.transaction('rw', [db.savingsGoals, db.savingsContributions], async () => {
      // Preserve historical monthly savings amounts even if a named goal is removed
      await db.savingsContributions
        .where('goalId')
        .equals(id)
        .modify({ goalId: 'general', updatedAt: nowIso() });
      await db.savingsGoals.delete(id);
    });
  },

  async listSavingsContributions(): Promise<SavingsContribution[]> {
    const rows = await db.savingsContributions.toArray();
    return rows.sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      return b.createdAt.localeCompare(a.createdAt);
    });
  },

  async syncGoalBalances(): Promise<void> {
    const [goals, contributions] = await Promise.all([
      db.savingsGoals.toArray(),
      db.savingsContributions.toArray(),
    ]);
    const totals = new Map<string, number>();
    for (const c of contributions) {
      totals.set(c.goalId, roundMoney((totals.get(c.goalId) ?? 0) + c.amount));
    }
    const ts = nowIso();
    for (const g of goals) {
      const nextAmount = totals.get(g.id) ?? 0;
      if (g.currentAmount !== nextAmount) {
        await db.savingsGoals.update(g.id, { currentAmount: nextAmount, updatedAt: ts });
      }
    }
  },

  async addSavingsContribution(input: {
    goalId: string;
    goalTitle: string;
    amount: number;
    date: string;
    notes?: string;
  }): Promise<SavingsContribution> {
    const amount = roundMoney(input.amount);
    if (amount <= 0) throw new Error('Savings amount must be greater than zero.');

    const ts = nowIso();
    const record: SavingsContribution = {
      id: createId('sav'),
      goalId: input.goalId || 'general',
      goalTitle: input.goalTitle.trim() || 'General Monthly Savings',
      amount,
      date: input.date,
      month: getMonthKey(input.date),
      notes: input.notes?.trim() || '',
      createdAt: ts,
      updatedAt: ts,
    };

    await db.transaction('rw', [db.savingsContributions, db.savingsGoals], async () => {
      await db.savingsContributions.put(record);
      await this.syncGoalBalances();
    });
    if (record.goalId && record.goalId !== 'general') {
      const updatedGoal = await db.savingsGoals.get(record.goalId);
      if (updatedGoal && updatedGoal.targetAmount > 0 && updatedGoal.currentAmount >= updatedGoal.targetAmount) {
        broadcastCelebration('savings-goal-completed', updatedGoal.title);
      }
    }
    return record;
  },

  async updateSavingsContribution(
    id: string,
    patch: Partial<Omit<SavingsContribution, 'id' | 'createdAt'>>
  ): Promise<SavingsContribution> {
    const existing = await db.savingsContributions.get(id);
    if (!existing) throw new Error('Savings entry not found.');

    const nextAmount =
      patch.amount !== undefined ? roundMoney(patch.amount) : existing.amount;
    if (nextAmount <= 0) throw new Error('Savings amount must be greater than zero.');

    const nextDate = patch.date ?? existing.date;
    const updated: SavingsContribution = {
      ...existing,
      ...patch,
      amount: nextAmount,
      date: nextDate,
      month: getMonthKey(nextDate),
      notes: patch.notes !== undefined ? patch.notes.trim() : existing.notes,
      updatedAt: nowIso(),
    };

    await db.transaction('rw', [db.savingsContributions, db.savingsGoals], async () => {
      await db.savingsContributions.put(updated);
      await this.syncGoalBalances();
    });
    return updated;
  },

  async deleteSavingsContribution(id: string): Promise<void> {
    await db.transaction('rw', [db.savingsContributions, db.savingsGoals], async () => {
      await db.savingsContributions.delete(id);
      await this.syncGoalBalances();
    });
  },

  async listCategoryBudgets(month: string): Promise<BudgetItem[]> {
    const rows = await db.budgets.where('month').equals(month).toArray();
    return rows.sort((a, b) => a.category.localeCompare(b.category));
  },

  async setCategoryBudget(input: {
    category: string;
    month: string;
    limitAmount: number;
    currency: string;
  }): Promise<BudgetItem> {
    const cleanCat = input.category.trim();
    if (!cleanCat) throw new Error('Category is required.');
    const limitAmount = roundMoney(input.limitAmount);
    if (limitAmount <= 0) throw new Error('Category limit must be greater than zero.');

    const slug = cleanCat.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const deterministicId = `cbg_${input.month}_${slug}`;
    const existing = await db.budgets.get(deterministicId);
    const ts = nowIso();
    const record: BudgetItem = {
      id: deterministicId,
      category: cleanCat,
      month: input.month,
      limitAmount,
      currency: input.currency || 'INR',
      createdAt: existing?.createdAt ?? ts,
      updatedAt: ts,
    };
    await db.budgets.put(record);
    return record;
  },

  async deleteCategoryBudget(id: string): Promise<void> {
    await db.budgets.delete(id);
  },

  async applyStarterCategoryBudgets(
    month: string,
    monthlyBudget: number,
    savingsTarget: number,
    currency = 'INR'
  ): Promise<BudgetItem[]> {
    const plan = scaleStarterCategoryPlan(monthlyBudget, savingsTarget);
    const created: BudgetItem[] = [];
    for (const item of plan) {
      if (item.limitAmount > 0) {
        created.push(
          await this.setCategoryBudget({
            category: item.category,
            month,
            limitAmount: item.limitAmount,
            currency,
          })
        );
      }
    }
    return created;
  },

  exportTreasuryCsv(
    transactions: FinanceTransaction[],
    contributions: SavingsContribution[],
    currency: string
  ): string {
    const header = [
      'RecordType',
      'Date',
      'CategoryOrGoal',
      'Description',
      'Amount',
      'Currency',
      'PaymentMethod',
      'Notes',
    ].join(',');

    const txRows = transactions.map((t) =>
      [
        escapeCsvCell(t.type),
        escapeCsvCell(t.date),
        escapeCsvCell(t.category),
        escapeCsvCell(t.description ?? t.title),
        escapeCsvCell(roundMoney(t.amount)),
        escapeCsvCell(t.currency || currency),
        escapeCsvCell(t.paymentMethod ?? ''),
        escapeCsvCell(t.notes ?? ''),
      ].join(',')
    );

    const savRows = contributions.map((c) =>
      [
        escapeCsvCell('savings'),
        escapeCsvCell(c.date),
        escapeCsvCell(c.goalTitle),
        escapeCsvCell('Savings deposit'),
        escapeCsvCell(roundMoney(c.amount)),
        escapeCsvCell(currency),
        escapeCsvCell(''),
        escapeCsvCell(c.notes ?? ''),
      ].join(',')
    );

    return [header, ...txRows, ...savRows].join('\r\n');
  },
};
