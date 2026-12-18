import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Download,
  Pencil,
  PiggyBank,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { treasuryRepository } from '../data/repositories/treasuryRepository';
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  PAYMENT_METHODS,
  computeCategoryBudgetProgress,
  computeDailyBudgetSummary,
  computeDailySeriesForMonth,
  computeMonthOverMonthComparison,
  computeMonthlyBudgetSummary,
  computeMonthlyHistory,
  computeSavingsFirstSummary,
  computeSavingsSummary,
  detectPotentialDuplicate,
  formatCurrency,
  formatMonthLabel,
  getLocalDateKey,
  getMonthKey,
  scaleStarterCategoryPlan,
  shiftMonthKey,
  type CategoryBudgetStatus,
} from '../data/treasuryCalculations';
import type {
  BudgetItem,
  FinanceTransaction,
  SavingsContribution,
  SavingsGoal,
  TreasuryConfig,
} from '../types/models';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { FieldLabel, Input, Select, Textarea, Toggle } from '../components/ui/FormFields';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { Tabs, type TabItem } from '../components/ui/Tabs';
import {
  CategoryDistributionChart,
  DailySpendingChart,
  MonthlyHistoryChart,
  SavingsHistoryChart,
} from '../components/treasury/TreasuryCharts';

type TreasuryTab = 'overview' | 'transactions' | 'savings' | 'budgets';

const TREASURY_TABS: TabItem<TreasuryTab>[] = [
  { id: 'overview', label: 'Overview', icon: <Wallet className="h-3.5 w-3.5" /> },
  { id: 'transactions', label: 'Transactions', icon: <Coins className="h-3.5 w-3.5" /> },
  { id: 'savings', label: 'Savings Goals', icon: <PiggyBank className="h-3.5 w-3.5" /> },
  { id: 'budgets', label: 'Budgets & Categories', icon: <SlidersHorizontal className="h-3.5 w-3.5" /> },
];

export function TreasuryPage() {
  const { settings } = useApp();
  const { showToast } = useToast();
  const currency = settings?.units.currency ?? 'INR';
  const todayKey = getLocalDateKey();

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TreasuryTab>('overview');
  const [selectedMonth, setSelectedMonth] = useState(() => getMonthKey(todayKey));

  const [config, setConfig] = useState<TreasuryConfig | null>(null);
  const [transactions, setTransactions] = useState<FinanceTransaction[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [contributions, setContributions] = useState<SavingsContribution[]>([]);
  const [categoryBudgets, setCategoryBudgets] = useState<BudgetItem[]>([]);

  // Inline daily budget quick editor
  const [editingDailyBudget, setEditingDailyBudget] = useState(false);
  const [dailyBudgetDraft, setDailyBudgetDraft] = useState('');

  // Quick Entry form state
  const [entryType, setEntryType] = useState<'expense' | 'income'>('expense');
  const [amountInput, setAmountInput] = useState('');
  const [descInput, setDescInput] = useState('');
  const [categoryInput, setCategoryInput] = useState<string>(DEFAULT_EXPENSE_CATEGORIES[0]);
  const [dateInput, setDateInput] = useState(todayKey);
  const [paymentMethodInput, setPaymentMethodInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [newCategoryInline, setNewCategoryInline] = useState('');
  const [showInlineCat, setShowInlineCat] = useState(false);
  const [submittingEntry, setSubmittingEntry] = useState(false);
  const [duplicateConfirm, setDuplicateConfirm] = useState<{
    existing: FinanceTransaction;
  } | null>(null);

  // Edit / Delete Transaction modal state
  const [editingTx, setEditingTx] = useState<FinanceTransaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<FinanceTransaction | null>(null);

  // Ledger filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterType, setFilterType] = useState<'all' | 'expense' | 'income'>('all');
  const [ledgerScope, setLedgerScope] = useState<'month' | 'all'>('month');

  // Savings state
  const [savGoalId, setSavGoalId] = useState<string>('general');
  const [savAmount, setSavAmount] = useState('');
  const [savDate, setSavDate] = useState(todayKey);
  const [savNotes, setSavNotes] = useState('');
  const [submittingSav, setSubmittingSav] = useState(false);
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('');
  const [newGoalDeadline, setNewGoalDeadline] = useState('');
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [deletingGoal, setDeletingGoal] = useState<SavingsGoal | null>(null);
  const [editingContrib, setEditingContrib] = useState<SavingsContribution | null>(null);
  const [deletingContrib, setDeletingContrib] = useState<SavingsContribution | null>(null);

  const loadTreasuryData = useCallback(async () => {
    const [cfg, txs, gls, contribs, cBudgets] = await Promise.all([
      treasuryRepository.getConfig(),
      treasuryRepository.listTransactions(),
      treasuryRepository.listSavingsGoals(),
      treasuryRepository.listSavingsContributions(),
      treasuryRepository.listCategoryBudgets(selectedMonth),
    ]);
    setConfig(cfg);
    setTransactions(txs);
    setGoals(gls);
    setContributions(contribs);
    setCategoryBudgets(cBudgets);
    setLoading(false);
  }, [selectedMonth]);

  useEffect(() => {
    void loadTreasuryData();
  }, [loadTreasuryData]);

  const expenseCategories = useMemo(
    () => [...DEFAULT_EXPENSE_CATEGORIES, ...(config?.customExpenseCategories ?? [])],
    [config?.customExpenseCategories]
  );

  const incomeCategories = useMemo(
    () => [...DEFAULT_INCOME_CATEGORIES, ...(config?.customIncomeCategories ?? [])],
    [config?.customIncomeCategories]
  );

  const activeCategoryOptions =
    entryType === 'expense' ? expenseCategories : incomeCategories;

  useEffect(() => {
    if (!activeCategoryOptions.includes(categoryInput)) {
      setCategoryInput(activeCategoryOptions[0] ?? 'Other');
    }
  }, [entryType, activeCategoryOptions, categoryInput]);

  // Derived summaries
  const dailySummary = useMemo(
    () => computeDailyBudgetSummary(transactions, config?.dailyBudget ?? 500, todayKey),
    [transactions, config?.dailyBudget, todayKey]
  );

  const monthlySummary = useMemo(
    () =>
      computeMonthlyBudgetSummary(
        transactions,
        config?.monthlyBudget ?? 12000,
        selectedMonth,
        todayKey
      ),
    [transactions, config?.monthlyBudget, selectedMonth, todayKey]
  );

  const dailySeries = useMemo(
    () => computeDailySeriesForMonth(transactions, selectedMonth),
    [transactions, selectedMonth]
  );

  const monthlyHistory = useMemo(
    () => computeMonthlyHistory(transactions, selectedMonth, 6),
    [transactions, selectedMonth]
  );

  const monthComparison = useMemo(
    () => computeMonthOverMonthComparison(transactions, selectedMonth),
    [transactions, selectedMonth]
  );

  const savingsSummary = useMemo(
    () =>
      computeSavingsSummary(
        goals,
        contributions,
        config?.monthlySavingsTarget ?? 3000,
        selectedMonth,
        6
      ),
    [goals, contributions, config?.monthlySavingsTarget, selectedMonth]
  );

  const categoryBudgetStatuses = useMemo(
    () => computeCategoryBudgetProgress(transactions, categoryBudgets, selectedMonth),
    [transactions, categoryBudgets, selectedMonth]
  );

  const savingsFirstSummary = useMemo(
    () =>
      computeSavingsFirstSummary({
        transactions,
        contributions,
        totalMonthlyBudget: config?.monthlyBudget ?? 12000,
        savingsReserved: config?.monthlySavingsTarget ?? 3000,
        monthKey: selectedMonth,
        todayKey,
        rolloverEnabled: Boolean(config?.rolloverEnabled),
      }),
    [
      transactions,
      contributions,
      config?.monthlyBudget,
      config?.monthlySavingsTarget,
      selectedMonth,
      todayKey,
      config?.rolloverEnabled,
    ]
  );

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((t) => {
      if (ledgerScope === 'month' && getMonthKey(t.date) !== selectedMonth) return false;
      if (filterType !== 'all' && t.type !== filterType) return false;
      if (filterCategory !== 'ALL' && t.category !== filterCategory) return false;
      if (q) {
        const text = `${t.description ?? t.title} ${t.category} ${t.notes} ${t.paymentMethod ?? ''}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, ledgerScope, selectedMonth, filterType, filterCategory, searchQuery]);

  const recentTransactions = useMemo(() => transactions.slice(0, 6), [transactions]);

  const commitQuickEntry = async () => {
    if (submittingEntry) return;
    setSubmittingEntry(true);
    try {
      const amount = Number(amountInput);
      const created = await treasuryRepository.addTransaction({
        type: entryType,
        amount,
        currency,
        category: categoryInput,
        description: descInput.trim(),
        date: dateInput || todayKey,
        paymentMethod: paymentMethodInput || undefined,
        notes: notesInput.trim(),
      });
      await loadTreasuryData();
      setSelectedMonth(getMonthKey(created.date));
      setAmountInput('');
      setDescInput('');
      setNotesInput('');
      showToast(
        `${entryType === 'expense' ? 'Expense' : 'Income'} recorded (${formatCurrency(created.amount, currency)}).`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save entry.', 'error');
    } finally {
      setSubmittingEntry(false);
    }
  };

  const handleQuickEntrySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(amountInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      showToast('Enter a positive amount.', 'warning');
      return;
    }
    if (!descInput.trim()) {
      showToast('Enter a short description for this entry.', 'warning');
      return;
    }

    const dup = detectPotentialDuplicate(transactions, {
      type: entryType,
      amount: parsed,
      category: categoryInput,
      description: descInput,
      date: dateInput || todayKey,
    });
    if (dup) {
      setDuplicateConfirm({ existing: dup });
      return;
    }
    await commitQuickEntry();
  };

  const handleAddInlineCategory = async () => {
    const trimmed = newCategoryInline.trim();
    if (!trimmed) return;
    const updated = await treasuryRepository.addCustomCategory(entryType, trimmed);
    setConfig(updated);
    setCategoryInput(trimmed);
    setNewCategoryInline('');
    setShowInlineCat(false);
    showToast(`Added custom category "${trimmed}".`, 'success');
  };

  const handleSaveInlineDailyBudget = async () => {
    const val = Number(dailyBudgetDraft);
    if (!Number.isFinite(val) || val < 0) {
      showToast('Enter a valid non-negative daily budget.', 'warning');
      return;
    }
    const updated = await treasuryRepository.updateConfig({ dailyBudget: val });
    setConfig(updated);
    setEditingDailyBudget(false);
    showToast(`Daily spending allowance updated to ${formatCurrency(updated.dailyBudget, currency)}.`, 'success');
  };

  const handleExportCsv = () => {
    const csv = treasuryRepository.exportTreasuryCsv(transactions, contributions, currency);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `oraculum-treasury-${todayKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Treasury records exported as CSV.', 'success');
  };

  if (loading || !config) {
    return (
      <Card variant="midnight" padding="lg">
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Opening The Treasury ledger...
        </p>
      </Card>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Illustrated Celestial Treasury Hero Banner */}
      <div
        className="stardust-overlay relative overflow-hidden rounded-2xl border"
        style={{
          borderColor: 'var(--border-brass)',
          background: 'var(--bg-surface)',
        }}
      >
        <img
          src="/art/treasury-vault.jpg"
          alt="Watercolour illustration of an enchanted celestial treasury desk"
          className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover opacity-55"
        />
        <div className="art-banner-scrim relative z-10 flex flex-col justify-between gap-4 p-5 sm:p-7 md:flex-row md:items-end">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="starlight">Personal Vault & Ledger</Badge>
              <Badge tone="arcane">Private Local Storage</Badge>
            </div>
            <h2 className="font-heading text-2xl font-semibold sm:text-3xl" style={{ color: 'var(--text-primary)' }}>
              The Treasury
            </h2>
            <p className="max-w-xl text-sm" style={{ color: 'var(--text-secondary)' }}>
              Track your daily spending allowance, monthly stewardship, and dedicated savings goals — privately and without judgement.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Month Navigator */}
            <div
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1"
              style={{
                background: 'color-mix(in srgb, var(--bg-surface) 88%, transparent)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setSelectedMonth((m) => shiftMonthKey(m, -1))}
                className="cursor-pointer rounded p-1 hover:bg-white/10"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[82px] text-center text-xs font-semibold">
                {formatMonthLabel(selectedMonth)}
              </span>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setSelectedMonth((m) => shiftMonthKey(m, 1))}
                className="cursor-pointer rounded p-1 hover:bg-white/10"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <Button
              variant="secondary"
              size="sm"
              icon={<Download className="h-3.5 w-3.5" />}
              onClick={handleExportCsv}
            >
              Export CSV
            </Button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <Tabs items={TREASURY_TABS} active={activeTab} onChange={setActiveTab} />

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Savings-First Monthly Plan Banner */}
          <Card variant="midnight" padding="md">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Badge tone="starlight">Savings-First Plan</Badge>
                  {savingsFirstSummary.rolloverAmount > 0 && (
                    <Badge tone="arcane">
                      +{formatCurrency(savingsFirstSummary.rolloverAmount, currency)} Rollover
                    </Badge>
                  )}
                </div>
                <h2 className="mt-1.5 font-heading text-lg font-semibold">
                  {formatMonthLabel(selectedMonth)} Allocation
                </h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Savings target is reserved before spendable allowance; transfers to Savings never double-count as expenses.
                </p>
              </div>
              {currency === 'INR' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Monthly total:
                  </span>
                  {[10000, 11000, 12000, 13000].map((preset) => {
                    const isActive = Math.round(config.monthlyBudget) === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={async () => {
                          const updated = await treasuryRepository.updateConfig({ monthlyBudget: preset });
                          setConfig(updated);
                          showToast(`Monthly budget set to ${formatCurrency(preset, currency)}.`, 'success');
                        }}
                        className="cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors"
                        style={{
                          background: isActive ? 'rgba(223, 201, 138, 0.22)' : 'var(--bg-input)',
                          color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                          border: `1px solid ${isActive ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                        }}
                      >
                        {formatCurrency(preset, currency)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div
                className="rounded-xl p-3"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Total Monthly Budget
                </div>
                <div className="mt-0.5 font-heading text-lg font-semibold">
                  {formatCurrency(savingsFirstSummary.totalMonthlyBudget, currency)}
                </div>
              </div>
              <div
                className="rounded-xl p-3"
                style={{ background: 'var(--bg-input)', border: '1px solid rgba(155, 134, 207, 0.28)' }}
              >
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Savings Reserved (Min Target)
                </div>
                <div className="mt-0.5 font-heading text-lg font-semibold" style={{ color: 'var(--accent-arcane)' }}>
                  {formatCurrency(savingsFirstSummary.savingsReserved, currency)}
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  Saved this month: {formatCurrency(savingsFirstSummary.savedThisMonth, currency)}
                </div>
              </div>
              <div
                className="rounded-xl p-3"
                style={{ background: 'var(--bg-input)', border: '1px solid rgba(223, 201, 138, 0.28)' }}
              >
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Spendable Budget
                </div>
                <div className="mt-0.5 font-heading text-lg font-semibold" style={{ color: 'var(--accent-primary)' }}>
                  {formatCurrency(savingsFirstSummary.spendableBudget, currency)}
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  Pace: {formatCurrency(savingsFirstSummary.suggestedDailySpendable, currency)}/day left
                </div>
              </div>
              <div
                className="rounded-xl p-3"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Spent vs Remaining Spendable
                </div>
                <div
                  className="mt-0.5 font-heading text-lg font-semibold"
                  style={{
                    color: savingsFirstSummary.isSpendableExceeded ? 'var(--accent-blush)' : 'var(--text-primary)',
                  }}
                >
                  {savingsFirstSummary.isSpendableExceeded
                    ? `Over by ${formatCurrency(savingsFirstSummary.spendableExceededBy, currency)}`
                    : `${formatCurrency(savingsFirstSummary.remainingSpendable, currency)} left`}
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  Spent: {formatCurrency(savingsFirstSummary.actualSpent, currency)} ({savingsFirstSummary.percentSpendableUsed}%)
                </div>
              </div>
            </div>
          </Card>

          {/* Top KPI Row */}
          <div className={`grid gap-4 ${config.incomeTrackingEnabled ? 'md:grid-cols-2 xl:grid-cols-4' : 'md:grid-cols-3'}`}>
            {/* 1. Daily Spending Allowance */}
            <Card variant="midnight" padding="md" className="flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                    Daily Allowance ({todayKey})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setDailyBudgetDraft(String(config.dailyBudget));
                      setEditingDailyBudget((prev) => !prev);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[11px] hover:bg-white/5"
                    style={{ color: 'var(--accent-primary)' }}
                    aria-label="Edit daily budget"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </div>

                {editingDailyBudget ? (
                  <div className="mt-2 flex items-center gap-2">
                    <Input
                      type="number"
                      min="0"
                      step="any"
                      aria-label="Daily budget amount"
                      value={dailyBudgetDraft}
                      onChange={(e) => setDailyBudgetDraft(e.target.value)}
                      className="py-1 text-sm"
                    />
                    <Button size="sm" onClick={handleSaveInlineDailyBudget}>
                      Save
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditingDailyBudget(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <div className="font-heading text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                      {dailySummary.isExceeded
                        ? `-${formatCurrency(dailySummary.exceededBy, currency)}`
                        : formatCurrency(dailySummary.remainingToday, currency)}
                    </div>
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      of {formatCurrency(dailySummary.dailyBudget, currency)}
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: 'var(--bg-input)' }}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.min(100, dailySummary.percentUsed)}%`,
                      background: dailySummary.isExceeded
                        ? 'var(--accent-blush)'
                        : 'var(--accent-primary)',
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span style={{ color: 'var(--text-secondary)' }}>
                    Spent today: <strong>{formatCurrency(dailySummary.spentToday, currency)}</strong>
                  </span>
                  <span style={{ color: dailySummary.isExceeded ? 'var(--accent-blush)' : 'var(--text-muted)' }}>
                    {dailySummary.percentUsed}% used
                  </span>
                </div>
                {dailySummary.isExceeded && (
                  <p className="text-xs" style={{ color: 'var(--accent-blush)' }}>
                    Exceeded by {formatCurrency(dailySummary.exceededBy, currency)} today — tomorrow begins anew.
                  </p>
                )}
              </div>
            </Card>

            {/* 2. Monthly Spending Budget */}
            <Card variant="midnight" padding="md" className="flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                    Monthly Budget ({formatMonthLabel(selectedMonth)})
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('budgets')}
                    className="cursor-pointer text-[11px] hover:underline"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Adjust
                  </button>
                </div>

                <div className="mt-1.5 flex items-baseline justify-between">
                  <div className="font-heading text-2xl font-bold">
                    {monthlySummary.isExceeded
                      ? `-${formatCurrency(monthlySummary.exceededBy, currency)}`
                      : formatCurrency(monthlySummary.remainingBudget, currency)}
                  </div>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    of {formatCurrency(monthlySummary.monthlyBudget, currency)}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: 'var(--bg-input)' }}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.min(100, monthlySummary.percentUsed)}%`,
                      background: monthlySummary.isExceeded ? 'var(--accent-blush)' : 'var(--accent-primary)',
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span style={{ color: 'var(--text-secondary)' }}>
                    Spent: <strong>{formatCurrency(monthlySummary.totalSpent, currency)}</strong>
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    Avg/day: {formatCurrency(monthlySummary.dailyAverage, currency)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {monthComparison.deltaAmount <= 0 ? (
                    <TrendingDown className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
                  ) : (
                    <TrendingUp className="h-3.5 w-3.5" style={{ color: 'var(--accent-blush)' }} />
                  )}
                  <span>
                    {monthComparison.previousSpent === 0
                      ? 'No spending recorded in prior month'
                      : `${monthComparison.deltaAmount >= 0 ? '+' : ''}${formatCurrency(monthComparison.deltaAmount, currency)} vs ${formatMonthLabel(monthComparison.previousMonthKey)}`}
                  </span>
                </div>
              </div>
            </Card>

            {/* 3. Monthly Savings Goal (Tracked Separately) */}
            <Card variant="midnight" padding="md" className="flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                    Monthly Savings
                  </span>
                  <Badge tone="arcane">Separate from budget</Badge>
                </div>

                <div className="mt-1.5 flex items-baseline justify-between">
                  <div className="font-heading text-2xl font-bold" style={{ color: 'var(--accent-primary)' }}>
                    {formatCurrency(savingsSummary.savedThisMonth, currency)}
                  </div>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    goal {formatCurrency(savingsSummary.monthlyTarget, currency)}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: 'var(--bg-input)' }}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${savingsSummary.percentCompleted}%`,
                      background: 'var(--accent-arcane)',
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span style={{ color: 'var(--text-secondary)' }}>
                    Remaining: {formatCurrency(savingsSummary.remainingThisMonth, currency)}
                  </span>
                  <span style={{ color: 'var(--accent-primary)' }}>
                    {savingsSummary.percentCompleted}% saved
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('savings')}
                  className="cursor-pointer text-left text-[11px] font-medium underline-offset-4 hover:underline"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Record savings or manage {goals.length} {goals.length === 1 ? 'goal' : 'goals'} →
                </button>
              </div>
            </Card>

            {/* 4. Optional Income vs Expenditure */}
            {config.incomeTrackingEnabled && (
              <Card variant="midnight" padding="md" className="flex flex-col justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                    Income vs Expenditure
                  </span>
                  <div className="mt-1.5 font-heading text-2xl font-bold">
                    {formatCurrency(monthlySummary.netBalance, currency)}
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Net balance in {formatMonthLabel(selectedMonth)}
                  </p>
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-muted)' }}>Income</span>
                    <span className="font-semibold" style={{ color: 'var(--accent-primary)' }}>
                      {formatCurrency(monthlySummary.totalIncome, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-muted)' }}>Expenses</span>
                    <span className="font-semibold" style={{ color: 'var(--accent-blush)' }}>
                      {formatCurrency(monthlySummary.totalSpent, currency)}
                    </span>
                  </div>
                </div>
              </Card>
            )}
          </div>

          {/* Quick Entry + Charts */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Quick Expense / Income Entry */}
            <Card variant="midnight" padding="lg" className="lg:col-span-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-heading text-xl font-semibold">Quick Ledger Entry</h3>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Totals & charts update immediately upon saving.
                  </p>
                </div>
                {config.incomeTrackingEnabled && (
                  <div className="inline-flex rounded-lg p-0.5" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}>
                    {(['expense', 'income'] as const).map((kind) => (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => setEntryType(kind)}
                        className="cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold capitalize"
                        style={
                          entryType === kind
                            ? { background: 'var(--bg-surface-elevated)', color: 'var(--accent-primary)' }
                            : { color: 'var(--text-muted)' }
                        }
                      >
                        {kind}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <form onSubmit={handleQuickEntrySubmit} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel htmlFor="tx-amount">Amount ({currency})</FieldLabel>
                    <Input
                      id="tx-amount"
                      type="number"
                      min="0.01"
                      step="any"
                      placeholder="e.g. 180"
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="tx-date">Date</FieldLabel>
                    <Input
                      id="tx-date"
                      type="date"
                      value={dateInput}
                      onChange={(e) => setDateInput(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel htmlFor="tx-desc">Description</FieldLabel>
                  <Input
                    id="tx-desc"
                    placeholder="e.g. Campus lunch & tea"
                    value={descInput}
                    onChange={(e) => setDescInput(e.target.value)}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="mb-1.5 flex items-baseline justify-between">
                      <label
                        htmlFor="tx-category"
                        className="text-xs font-semibold tracking-wide uppercase"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Category
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowInlineCat((s) => !s)}
                        className="cursor-pointer text-[11px] hover:underline"
                        style={{ color: 'var(--accent-primary)' }}
                      >
                        + Custom
                      </button>
                    </div>
                    <Select
                      id="tx-category"
                      value={categoryInput}
                      onChange={(e) => setCategoryInput(e.target.value)}
                    >
                      {activeCategoryOptions.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <FieldLabel htmlFor="tx-method" hint="Optional">
                      Payment Method
                    </FieldLabel>
                    <Select
                      id="tx-method"
                      value={paymentMethodInput}
                      onChange={(e) => setPaymentMethodInput(e.target.value)}
                    >
                      <option value="">Not specified</option>
                      {PAYMENT_METHODS.map((pm) => (
                        <option key={pm} value={pm}>
                          {pm}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                {showInlineCat && (
                  <div className="flex gap-2">
                    <Input
                      placeholder="New category name..."
                      value={newCategoryInline}
                      onChange={(e) => setNewCategoryInline(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleAddInlineCategory();
                        }
                      }}
                    />
                    <Button variant="secondary" size="sm" onClick={handleAddInlineCategory}>
                      Add
                    </Button>
                  </div>
                )}

                <div>
                  <FieldLabel htmlFor="tx-notes" hint="Optional">
                    Notes
                  </FieldLabel>
                  <Input
                    id="tx-notes"
                    placeholder="Optional reflection or receipt note..."
                    value={notesInput}
                    onChange={(e) => setNotesInput(e.target.value)}
                  />
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  disabled={submittingEntry}
                  className="w-full"
                  icon={<Plus className="h-4 w-4" />}
                >
                  {entryType === 'expense' ? 'Record Expense' : 'Record Income'}
                </Button>
              </form>
            </Card>

            {/* Category Distribution + Daily Spending Charts */}
            <div className="space-y-6 lg:col-span-7">
              <Card variant="midnight" padding="lg">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-heading text-lg font-semibold">
                    Spending by Category · {formatMonthLabel(selectedMonth)}
                  </h3>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {monthlySummary.byCategory.length} active
                  </span>
                </div>
                <CategoryDistributionChart
                  items={monthlySummary.byCategory}
                  totalSpent={monthlySummary.totalSpent}
                  currency={currency}
                />
              </Card>

              <Card variant="midnight" padding="lg">
                <h3 className="font-heading mb-3 text-lg font-semibold">
                  Daily Spending · {formatMonthLabel(selectedMonth)}
                </h3>
                <DailySpendingChart
                  series={dailySeries}
                  dailyBudget={config.dailyBudget}
                  currency={currency}
                />
              </Card>
            </div>
          </div>

          {/* Bottom Row: Monthly History & Recent Transactions */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card variant="midnight" padding="lg" className="lg:col-span-6">
              <h3 className="font-heading mb-3 text-lg font-semibold">
                {config.incomeTrackingEnabled ? 'Income vs. Expenditure (6 Months)' : 'Monthly Spending History'}
              </h3>
              <MonthlyHistoryChart
                history={monthlyHistory}
                currency={currency}
                showIncome={config.incomeTrackingEnabled}
              />
            </Card>

            <Card variant="midnight" padding="lg" className="lg:col-span-6">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-heading text-lg font-semibold">Recent Transactions</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('transactions')}
                  className="cursor-pointer text-xs font-medium hover:underline"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  View all ({transactions.length}) →
                </button>
              </div>
              {recentTransactions.length === 0 ? (
                <p className="py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                  No entries yet. Use the Quick Ledger form to log your first expense.
                </p>
              ) : (
                <div className="space-y-2">
                  {recentTransactions.map((tx) => (
                    <TransactionRow
                      key={tx.id}
                      tx={tx}
                      currency={currency}
                      onEdit={() => setEditingTx(tx)}
                      onDelete={() => setDeletingTx(tx)}
                    />
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Budget vs. Actual Comparison Card */}
          <Card variant="midnight" padding="md" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-heading text-lg font-semibold">Budget vs. Actual Spending</h3>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {formatMonthLabel(selectedMonth)}
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 text-xs">
              <div className="space-y-1.5 rounded-xl p-3" style={{ background: 'var(--bg-input)' }}>
                <div className="flex justify-between font-medium">
                  <span>Daily Allowance vs. Today Actual</span>
                  <span>
                    {formatCurrency(dailySummary.spentToday, currency)} / {formatCurrency(dailySummary.dailyBudget, currency)}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: 'var(--bg-surface)' }}>
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, dailySummary.percentUsed)}%`,
                      background: dailySummary.isExceeded ? 'var(--accent-blush)' : 'var(--accent-primary)',
                    }}
                  />
                </div>
              </div>
              <div className="space-y-1.5 rounded-xl p-3" style={{ background: 'var(--bg-input)' }}>
                <div className="flex justify-between font-medium">
                  <span>Monthly Budget vs. Month Actual</span>
                  <span>
                    {formatCurrency(monthlySummary.totalSpent, currency)} / {formatCurrency(monthlySummary.monthlyBudget, currency)}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: 'var(--bg-surface)' }}>
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, monthlySummary.percentUsed)}%`,
                      background: monthlySummary.isExceeded ? 'var(--accent-blush)' : 'var(--accent-primary)',
                    }}
                  />
                </div>
              </div>
            </div>
          </Card>

          {/* Category Budget Watchlist when configured */}
          {categoryBudgetStatuses.length > 0 && (
            <Card variant="midnight" padding="lg" className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-lg font-semibold">
                  Category Budgets · {formatMonthLabel(selectedMonth)}
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('budgets')}
                  className="cursor-pointer text-xs font-medium hover:underline"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  Manage Limits →
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {categoryBudgetStatuses.map((cb) => (
                  <div
                    key={cb.id}
                    className="rounded-xl p-3 text-xs"
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
                  >
                    <div className="flex justify-between font-semibold">
                      <span>{cb.category}</span>
                      <span style={{ color: cb.isExceeded ? 'var(--accent-blush)' : 'var(--accent-primary)' }}>
                        {formatCurrency(cb.spent, currency)} / {formatCurrency(cb.limitAmount, currency)}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--bg-surface)' }}>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, cb.percentUsed)}%`,
                          background: cb.isExceeded ? 'var(--accent-blush)' : 'var(--accent-primary)',
                        }}
                      />
                    </div>
                    <div className="mt-1 flex justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      <span>
                        {cb.isExceeded
                          ? `${formatCurrency(cb.exceededBy, currency)} over`
                          : `${formatCurrency(cb.remaining, currency)} left`}
                      </span>
                      <span>{cb.percentUsed}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* TRANSACTIONS LEDGER TAB */}
      {activeTab === 'transactions' && (
        <div className="space-y-5">
          <Card variant="midnight" padding="md">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-2.5 left-3 h-4 w-4"
                  style={{ color: 'var(--text-muted)' }}
                />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search description or notes..."
                  className="pl-9"
                />
              </div>
              <Select
                aria-label="Filter by category"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
              >
                <option value="ALL">All Categories</option>
                {[...new Set([...expenseCategories, ...incomeCategories])].map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </Select>
              <Select
                aria-label="Filter by type"
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as 'all' | 'expense' | 'income')}
              >
                <option value="all">Expenses & Income</option>
                <option value="expense">Expenses Only</option>
                <option value="income">Income Only</option>
              </Select>
              <Select
                aria-label="Scope"
                value={ledgerScope}
                onChange={(e) => setLedgerScope(e.target.value as 'month' | 'all')}
              >
                <option value="month">{formatMonthLabel(selectedMonth)} Only</option>
                <option value="all">All Time</option>
              </Select>
            </div>
          </Card>

          {filteredTransactions.length === 0 ? (
            <EmptyState
              icon={<Coins className="h-5 w-5" />}
              title="No matching transactions"
              description="Adjust your filters or switch to Overview to record a new transaction."
              action={
                <Button variant="secondary" onClick={() => setActiveTab('overview')}>
                  Back to Overview
                </Button>
              }
            />
          ) : (
            <Card variant="midnight" padding="md" className="space-y-2">
              {filteredTransactions.map((tx) => (
                <TransactionRow
                  key={tx.id}
                  tx={tx}
                  currency={currency}
                  showDetails
                  onEdit={() => setEditingTx(tx)}
                  onDelete={() => setDeletingTx(tx)}
                />
              ))}
            </Card>
          )}
        </div>
      )}

      {/* SAVINGS GOALS TAB */}
      {activeTab === 'savings' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Monthly Savings Summary + History */}
            <Card variant="midnight" padding="lg" className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <Badge tone="arcane">Tracked Independently</Badge>
                  <h3 className="font-heading mt-1.5 text-xl font-semibold">
                    Monthly Savings · {formatMonthLabel(selectedMonth)}
                  </h3>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Only money you explicitly record as saved counts here — never unspent spending allowance.
                  </p>
                </div>
                <div className="text-right">
                  <div className="font-heading text-2xl font-bold" style={{ color: 'var(--accent-primary)' }}>
                    {formatCurrency(savingsSummary.savedThisMonth, currency)}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Target {formatCurrency(savingsSummary.monthlyTarget, currency)} ({savingsSummary.percentCompleted}%)
                  </div>
                </div>
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--bg-input)' }}>
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${savingsSummary.percentCompleted}%`,
                    background: 'var(--accent-arcane)',
                  }}
                />
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg p-3" style={{ background: 'var(--bg-input)' }}>
                  <div style={{ color: 'var(--text-muted)' }}>Target</div>
                  <div className="mt-0.5 font-semibold">{formatCurrency(savingsSummary.monthlyTarget, currency)}</div>
                </div>
                <div className="rounded-lg p-3" style={{ background: 'var(--bg-input)' }}>
                  <div style={{ color: 'var(--text-muted)' }}>Saved</div>
                  <div className="mt-0.5 font-semibold" style={{ color: 'var(--accent-primary)' }}>
                    {formatCurrency(savingsSummary.savedThisMonth, currency)}
                  </div>
                </div>
                <div className="rounded-lg p-3" style={{ background: 'var(--bg-input)' }}>
                  <div style={{ color: 'var(--text-muted)' }}>Remaining</div>
                  <div className="mt-0.5 font-semibold">{formatCurrency(savingsSummary.remainingThisMonth, currency)}</div>
                </div>
              </div>

              <SavingsHistoryChart
                history={savingsSummary.monthlyHistory}
                monthlyTarget={savingsSummary.monthlyTarget}
                currency={currency}
              />
            </Card>

            {/* Record Savings Entry */}
            <Card variant="midnight" padding="lg" className="lg:col-span-5">
              <h3 className="font-heading text-xl font-semibold">Record Money Saved</h3>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                Assign savings to a named goal or General Monthly Savings.
              </p>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const amt = Number(savAmount);
                  if (!Number.isFinite(amt) || amt <= 0) {
                    showToast('Enter a positive savings amount.', 'warning');
                    return;
                  }
                  if (submittingSav) return;
                  setSubmittingSav(true);
                  try {
                    const matchedGoal = goals.find((g) => g.id === savGoalId);
                    await treasuryRepository.addSavingsContribution({
                      goalId: matchedGoal ? matchedGoal.id : 'general',
                      goalTitle: matchedGoal ? matchedGoal.title : 'General Monthly Savings',
                      amount: amt,
                      date: savDate || todayKey,
                      notes: savNotes,
                    });
                    await loadTreasuryData();
                    setSavAmount('');
                    setSavNotes('');
                    showToast(`Saved ${formatCurrency(amt, currency)}!`, 'success');
                  } catch (err) {
                    showToast(err instanceof Error ? err.message : 'Unable to save entry.', 'error');
                  } finally {
                    setSubmittingSav(false);
                  }
                }}
                className="mt-4 space-y-3.5"
              >
                <div>
                  <FieldLabel htmlFor="sav-goal">Savings Goal</FieldLabel>
                  <Select
                    id="sav-goal"
                    value={savGoalId}
                    onChange={(e) => setSavGoalId(e.target.value)}
                  >
                    <option value="general">General Monthly Savings</option>
                    {goals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title} ({formatCurrency(g.currentAmount, currency)} /{' '}
                        {formatCurrency(g.targetAmount, currency)})
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel htmlFor="sav-amount">Amount Saved ({currency})</FieldLabel>
                    <Input
                      id="sav-amount"
                      type="number"
                      min="0.01"
                      step="any"
                      placeholder="e.g. 1200"
                      value={savAmount}
                      onChange={(e) => setSavAmount(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="sav-date">Date</FieldLabel>
                    <Input
                      id="sav-date"
                      type="date"
                      value={savDate}
                      onChange={(e) => setSavDate(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel htmlFor="sav-notes" hint="Optional">
                    Note
                  </FieldLabel>
                  <Input
                    id="sav-notes"
                    placeholder="e.g. Set aside from stipend"
                    value={savNotes}
                    onChange={(e) => setSavNotes(e.target.value)}
                  />
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  disabled={submittingSav}
                  className="w-full"
                  icon={<PiggyBank className="h-4 w-4" />}
                >
                  Record Savings
                </Button>
              </form>
            </Card>
          </div>

          {/* Named Multi-Goal Tracker + Create Goal */}
          <Card variant="midnight" padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-xl font-semibold">Named Savings Goals</h3>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Track multiple separate goals alongside your monthly target.
                </p>
              </div>
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Total saved all-time: <strong>{formatCurrency(savingsSummary.totalSavedAllTime, currency)}</strong>
              </span>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const target = Number(newGoalTarget);
                if (!newGoalTitle.trim() || !Number.isFinite(target) || target <= 0) {
                  showToast('Enter a goal name and positive target amount.', 'warning');
                  return;
                }
                await treasuryRepository.addSavingsGoal({
                  title: newGoalTitle.trim(),
                  targetAmount: target,
                  currency,
                  deadline: newGoalDeadline || undefined,
                });
                await loadTreasuryData();
                setNewGoalTitle('');
                setNewGoalTarget('');
                setNewGoalDeadline('');
                showToast('Savings goal created.', 'success');
              }}
              className="grid gap-3 rounded-xl p-3.5 sm:grid-cols-4"
              style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
            >
              <Input
                placeholder="Goal name (e.g. Telescope)"
                value={newGoalTitle}
                onChange={(e) => setNewGoalTitle(e.target.value)}
                required
              />
              <Input
                type="number"
                min="1"
                step="any"
                placeholder={`Target (${currency})`}
                value={newGoalTarget}
                onChange={(e) => setNewGoalTarget(e.target.value)}
                required
              />
              <Input
                type="date"
                aria-label="Target date optional"
                value={newGoalDeadline}
                onChange={(e) => setNewGoalDeadline(e.target.value)}
              />
              <Button type="submit" variant="secondary" icon={<Plus className="h-4 w-4" />}>
                Create Goal
              </Button>
            </form>

            {savingsSummary.goalSummaries.length === 0 ? (
              <p className="py-4 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                No named goals yet. Create one above to track specific savings milestones.
              </p>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {savingsSummary.goalSummaries.map(({ goal, savedAmount, remainingAmount, percentCompleted }) => (
                  <div
                    key={goal.id}
                    className="rounded-xl p-4"
                    style={{ background: 'var(--bg-surface-elevated)', border: '1px solid var(--border-subtle)' }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold">{goal.title}</div>
                        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {formatCurrency(savedAmount, currency)} saved of{' '}
                          {formatCurrency(goal.targetAmount, currency)} ({percentCompleted}%)
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          aria-label={`Edit goal ${goal.title}`}
                          onClick={() => setEditingGoal(goal)}
                          className="cursor-pointer rounded p-1.5 hover:bg-white/10"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete goal ${goal.title}`}
                          onClick={() => setDeletingGoal(goal)}
                          className="cursor-pointer rounded p-1.5 hover:bg-white/10"
                          style={{ color: 'var(--accent-blush)' }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full" style={{ background: 'var(--bg-input)' }}>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${percentCompleted}%`,
                          background: 'var(--accent-primary)',
                        }}
                      />
                    </div>
                    <div className="mt-2 flex justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      <span>Remaining: {formatCurrency(remainingAmount, currency)}</span>
                      {goal.deadline && <span>Target date: {goal.deadline}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Savings Entries Log (Edit/Delete) */}
          <Card variant="midnight" padding="lg" className="space-y-3">
            <h3 className="font-heading text-lg font-semibold">Savings History</h3>
            {contributions.length === 0 ? (
              <p className="py-4 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                No savings entries recorded yet.
              </p>
            ) : (
              <div className="space-y-2">
                {contributions.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-3.5 py-2.5"
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
                  >
                    <div>
                      <div className="text-sm font-medium">{c.goalTitle}</div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {c.date}
                        {c.notes ? ` · ${c.notes}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold" style={{ color: 'var(--accent-primary)' }}>
                        +{formatCurrency(c.amount, currency)}
                      </span>
                      <button
                        type="button"
                        aria-label="Edit savings entry"
                        onClick={() => setEditingContrib(c)}
                        className="cursor-pointer rounded p-1.5 hover:bg-white/10"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Delete savings entry"
                        onClick={() => setDeletingContrib(c)}
                        className="cursor-pointer rounded p-1.5 hover:bg-white/10"
                        style={{ color: 'var(--accent-blush)' }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* BUDGETS & CATEGORIES TAB */}
      {activeTab === 'budgets' && (
        <BudgetSettingsPanel
          config={config}
          currency={currency}
          selectedMonth={selectedMonth}
          expenseCategories={expenseCategories}
          categoryBudgetStatuses={categoryBudgetStatuses}
          onSaveConfig={async (patch) => {
            const updated = await treasuryRepository.updateConfig(patch);
            setConfig(updated);
            showToast('Treasury budgets updated.', 'success');
          }}
          onAddCategory={async (kind, name) => {
            const updated = await treasuryRepository.addCustomCategory(kind, name);
            setConfig(updated);
            showToast(`Category "${name}" added.`, 'success');
          }}
          onRemoveCategory={async (kind, name) => {
            const updated = await treasuryRepository.removeCustomCategory(kind, name);
            setConfig(updated);
            showToast(`Category "${name}" removed.`, 'info');
          }}
          onSetCategoryBudget={async (category, limitAmount) => {
            await treasuryRepository.setCategoryBudget({
              category,
              month: selectedMonth,
              limitAmount,
              currency,
            });
            await loadTreasuryData();
            showToast(`Set ${category} budget for ${formatMonthLabel(selectedMonth)}.`, 'success');
          }}
          onDeleteCategoryBudget={async (id) => {
            await treasuryRepository.deleteCategoryBudget(id);
            await loadTreasuryData();
            showToast('Category budget removed.', 'info');
          }}
          onApplyStarterPlan={async () => {
            await treasuryRepository.applyStarterCategoryBudgets(
              selectedMonth,
              config.monthlyBudget,
              config.monthlySavingsTarget,
              currency
            );
            await loadTreasuryData();
            showToast(
              `Applied suggested category budgets for ${formatCurrency(config.monthlyBudget, currency)}.`,
              'success'
            );
          }}
          onExportCsv={handleExportCsv}
        />
      )}

      {/* Duplicate Guard Dialog */}
      <ConfirmDialog
        open={Boolean(duplicateConfirm)}
        onClose={() => setDuplicateConfirm(null)}
        onConfirm={commitQuickEntry}
        title="Possible duplicate entry"
        message={
          duplicateConfirm
            ? `You already recorded "${duplicateConfirm.existing.description ?? duplicateConfirm.existing.title}" (${formatCurrency(duplicateConfirm.existing.amount, currency)}) in ${duplicateConfirm.existing.category} on ${duplicateConfirm.existing.date}. Save this entry anyway?`
            : ''
        }
        confirmLabel="Save Anyway"
      />

      {/* Edit Transaction Modal */}
      {editingTx && (
        <EditTransactionModal
          tx={editingTx}
          currency={currency}
          expenseCategories={expenseCategories}
          incomeCategories={incomeCategories}
          onClose={() => setEditingTx(null)}
          onSave={async (patch) => {
            await treasuryRepository.updateTransaction(editingTx.id, patch);
            await loadTreasuryData();
            setEditingTx(null);
            showToast('Transaction updated & totals recalculated.', 'success');
          }}
        />
      )}

      {/* Delete Transaction Confirm */}
      <ConfirmDialog
        open={Boolean(deletingTx)}
        onClose={() => setDeletingTx(null)}
        onConfirm={async () => {
          if (!deletingTx) return;
          await treasuryRepository.deleteTransaction(deletingTx.id);
          await loadTreasuryData();
          showToast('Transaction deleted & totals recalculated.', 'info');
        }}
        title="Delete transaction?"
        message={
          deletingTx
            ? `Remove "${deletingTx.description ?? deletingTx.title}" (${formatCurrency(deletingTx.amount, currency)}) from ${deletingTx.date}?`
            : ''
        }
        confirmLabel="Delete"
        danger
      />

      {/* Edit Savings Goal Modal */}
      {editingGoal && (
        <EditGoalModal
          goal={editingGoal}
          currency={currency}
          onClose={() => setEditingGoal(null)}
          onSave={async (patch) => {
            await treasuryRepository.updateSavingsGoal(editingGoal.id, patch);
            await loadTreasuryData();
            setEditingGoal(null);
            showToast('Savings goal updated.', 'success');
          }}
        />
      )}

      {/* Delete Savings Goal Confirm */}
      <ConfirmDialog
        open={Boolean(deletingGoal)}
        onClose={() => setDeletingGoal(null)}
        onConfirm={async () => {
          if (!deletingGoal) return;
          await treasuryRepository.deleteSavingsGoal(deletingGoal.id);
          await loadTreasuryData();
          showToast('Goal deleted (past monthly savings totals preserved).', 'info');
        }}
        title="Delete savings goal?"
        message={
          deletingGoal
            ? `Delete "${deletingGoal.title}"? Past monthly savings records remain in your historical totals.`
            : ''
        }
        confirmLabel="Delete Goal"
        danger
      />

      {/* Edit Savings Contribution Modal */}
      {editingContrib && (
        <EditContributionModal
          contrib={editingContrib}
          currency={currency}
          onClose={() => setEditingContrib(null)}
          onSave={async (patch) => {
            await treasuryRepository.updateSavingsContribution(editingContrib.id, patch);
            await loadTreasuryData();
            setEditingContrib(null);
            showToast('Savings entry updated.', 'success');
          }}
        />
      )}

      {/* Delete Savings Contribution Confirm */}
      <ConfirmDialog
        open={Boolean(deletingContrib)}
        onClose={() => setDeletingContrib(null)}
        onConfirm={async () => {
          if (!deletingContrib) return;
          await treasuryRepository.deleteSavingsContribution(deletingContrib.id);
          await loadTreasuryData();
          showToast('Savings entry deleted.', 'info');
        }}
        title="Delete savings entry?"
        message={
          deletingContrib
            ? `Remove saved ${formatCurrency(deletingContrib.amount, currency)} entry from ${deletingContrib.date}?`
            : ''
        }
        confirmLabel="Delete Entry"
        danger
      />
    </div>
  );
}

function TransactionRow({
  tx,
  currency,
  showDetails = false,
  onEdit,
  onDelete,
}: {
  tx: FinanceTransaction;
  currency: string;
  showDetails?: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const isIncome = tx.type === 'income';
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 transition-colors hover:bg-white/[0.03]"
      style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm font-medium">{tx.description ?? tx.title}</span>
          <Badge>{tx.category}</Badge>
          {tx.paymentMethod && (
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {tx.paymentMethod}
            </span>
          )}
        </div>
        <div className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
          {tx.date}
          {showDetails && tx.notes ? ` · ${tx.notes}` : ''}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span
          className="text-sm font-semibold"
          style={{ color: isIncome ? 'var(--accent-primary)' : 'var(--text-primary)' }}
        >
          {isIncome ? '+' : '-'}
          {formatCurrency(tx.amount, tx.currency || currency)}
        </span>
        <button
          type="button"
          aria-label={`Edit ${tx.description ?? tx.title}`}
          onClick={onEdit}
          className="cursor-pointer rounded p-1.5 hover:bg-white/10"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          aria-label={`Delete ${tx.description ?? tx.title}`}
          onClick={onDelete}
          className="cursor-pointer rounded p-1.5 hover:bg-white/10"
          style={{ color: 'var(--accent-blush)' }}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

function BudgetSettingsPanel({
  config,
  currency,
  selectedMonth,
  expenseCategories,
  categoryBudgetStatuses,
  onSaveConfig,
  onAddCategory,
  onRemoveCategory,
  onSetCategoryBudget,
  onDeleteCategoryBudget,
  onApplyStarterPlan,
  onExportCsv,
}: {
  config: TreasuryConfig;
  currency: string;
  selectedMonth: string;
  expenseCategories: string[];
  categoryBudgetStatuses: CategoryBudgetStatus[];
  onSaveConfig: (patch: Partial<TreasuryConfig>) => Promise<void>;
  onAddCategory: (kind: 'expense' | 'income', name: string) => Promise<void>;
  onRemoveCategory: (kind: 'expense' | 'income', name: string) => Promise<void>;
  onSetCategoryBudget: (category: string, limitAmount: number) => Promise<void>;
  onDeleteCategoryBudget: (id: string) => Promise<void>;
  onApplyStarterPlan: () => Promise<void>;
  onExportCsv: () => void;
}) {
  const [dailyBudget, setDailyBudget] = useState(String(config.dailyBudget));
  const [monthlyBudget, setMonthlyBudget] = useState(String(config.monthlyBudget));
  const [monthlySavingsTarget, setMonthlySavingsTarget] = useState(String(config.monthlySavingsTarget));
  const [incomeEnabled, setIncomeEnabled] = useState(config.incomeTrackingEnabled);
  const [rolloverEnabled, setRolloverEnabled] = useState(Boolean(config.rolloverEnabled));
  const [catDraft, setCatDraft] = useState('');
  const [cbCat, setCbCat] = useState(expenseCategories[0] ?? 'Food & Eating Out');
  const [cbLimit, setCbLimit] = useState('2500');

  const draftSpendable = Math.max(
    0,
    (Number(monthlyBudget) || 0) - (Number(monthlySavingsTarget) || 0)
  );
  const starterPreview = scaleStarterCategoryPlan(
    Number(monthlyBudget) || config.monthlyBudget,
    Number(monthlySavingsTarget) || config.monthlySavingsTarget
  );

  return (
    <div className="space-y-6">
      <Card variant="midnight" padding="lg">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onSaveConfig({
              dailyBudget: Math.max(0, Number(dailyBudget) || 0),
              monthlyBudget: Math.max(0, Number(monthlyBudget) || 0),
              monthlySavingsTarget: Math.max(0, Number(monthlySavingsTarget) || 0),
              incomeTrackingEnabled: incomeEnabled,
              rolloverEnabled,
            });
          }}
          className="space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-heading text-xl font-semibold">Budgets & Allowances ({currency})</h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Change your preferred currency anytime in Settings → Units.
              </p>
            </div>
            <Sparkles className="h-5 w-5" style={{ color: 'var(--accent-primary)' }} />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <FieldLabel htmlFor="cfg-daily">Daily Spending Budget</FieldLabel>
              <Input
                id="cfg-daily"
                type="number"
                min="0"
                step="any"
                value={dailyBudget}
                onChange={(e) => setDailyBudget(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="cfg-monthly">Total Monthly Budget</FieldLabel>
              <Input
                id="cfg-monthly"
                type="number"
                min="0"
                step="any"
                value={monthlyBudget}
                onChange={(e) => setMonthlyBudget(e.target.value)}
              />
              {currency === 'INR' && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {[10000, 11000, 12000, 13000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMonthlyBudget(String(preset))}
                      className="cursor-pointer rounded-md px-2 py-0.5 text-[11px] transition-colors"
                      style={{
                        background:
                          Number(monthlyBudget) === preset
                            ? 'rgba(223, 201, 138, 0.2)'
                            : 'var(--bg-input)',
                        color:
                          Number(monthlyBudget) === preset
                            ? 'var(--accent-primary)'
                            : 'var(--text-muted)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      {formatCurrency(preset, currency)}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div>
              <FieldLabel htmlFor="cfg-savings">Monthly Savings Target (Min ₹3,000)</FieldLabel>
              <Input
                id="cfg-savings"
                type="number"
                min="0"
                step="any"
                value={monthlySavingsTarget}
                onChange={(e) => setMonthlySavingsTarget(e.target.value)}
              />
            </div>
          </div>

          <div
            className="rounded-xl px-3.5 py-2.5 text-xs"
            style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
          >
            Spendable Monthly Balance after Savings:{' '}
            <strong style={{ color: 'var(--accent-primary)' }}>
              {formatCurrency(draftSpendable, currency)}
            </strong>{' '}
            ({formatCurrency(Number(monthlyBudget) || 0, currency)} total −{' '}
            {formatCurrency(Number(monthlySavingsTarget) || 0, currency)} reserved)
          </div>

          <Toggle
            checked={rolloverEnabled}
            onChange={setRolloverEnabled}
            label="Rollover Unused Spendable Funds"
            description="Adds unused spendable balance from the previous month when that month has recorded activity."
          />

          <Toggle
            checked={incomeEnabled}
            onChange={setIncomeEnabled}
            label="Enable Income Tracking"
            description="Displays income entry toggle and Income vs. Expenditure comparisons."
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <Button
              type="button"
              variant="secondary"
              icon={<Download className="h-4 w-4" />}
              onClick={onExportCsv}
            >
              Export Ledger (CSV)
            </Button>
            <Button type="submit" variant="primary">
              Save Budget Settings
            </Button>
          </div>
        </form>
      </Card>

      <Card variant="midnight" padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-heading text-xl font-semibold">
              Category Budgets · {formatMonthLabel(selectedMonth)}
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Assign optional monthly limits per expense category to see exactly where spending flows.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={<Sparkles className="h-3.5 w-3.5" />}
            onClick={() => void onApplyStarterPlan()}
          >
            Apply Suggested Category Plan
          </Button>
        </div>

        <div
          className="rounded-xl p-3 text-[11px]"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}
        >
          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
            Suggested spendable split:
          </span>{' '}
          {starterPreview
            .map((item) => `${item.category}: ${formatCurrency(item.limitAmount, currency)}`)
            .join(' · ')}
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const val = Number(cbLimit);
            if (!Number.isFinite(val) || val <= 0) return;
            await onSetCategoryBudget(cbCat, val);
          }}
          className="grid gap-3 sm:grid-cols-3"
        >
          <Select aria-label="Category for budget" value={cbCat} onChange={(e) => setCbCat(e.target.value)}>
            {expenseCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Input
            type="number"
            min="1"
            step="any"
            placeholder={`Monthly limit (${currency})`}
            value={cbLimit}
            onChange={(e) => setCbLimit(e.target.value)}
            required
          />
          <Button type="submit" variant="primary" icon={<Plus className="h-4 w-4" />}>
            Set Category Limit
          </Button>
        </form>

        {categoryBudgetStatuses.length > 0 && (
          <div className="space-y-2">
            {categoryBudgetStatuses.map((cb) => (
              <div
                key={cb.id}
                className="rounded-xl p-3 text-xs"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{cb.category}</span>
                  <div className="flex items-center gap-2">
                    <span style={{ color: cb.isExceeded ? 'var(--accent-blush)' : 'var(--text-secondary)' }}>
                      {formatCurrency(cb.spent, currency)} / {formatCurrency(cb.limitAmount, currency)} ({cb.percentUsed}%)
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${cb.category} budget`}
                      onClick={() => void onDeleteCategoryBudget(cb.id)}
                      className="cursor-pointer rounded p-1 hover:bg-white/10"
                      style={{ color: 'var(--accent-blush)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--bg-surface)' }}>
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, cb.percentUsed)}%`,
                      background: cb.isExceeded ? 'var(--accent-blush)' : 'var(--accent-primary)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card variant="midnight" padding="lg" className="space-y-4">
        <h3 className="font-heading text-xl font-semibold">Expense Categories</h3>
        <div className="flex flex-wrap gap-1.5">
          {DEFAULT_EXPENSE_CATEGORIES.map((cat) => (
            <Badge key={cat}>{cat}</Badge>
          ))}
          {config.customExpenseCategories.map((cat) => (
            <span
              key={cat}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
              style={{
                background: 'rgba(155, 134, 207, 0.16)',
                color: 'var(--accent-arcane)',
                border: '1px solid rgba(155, 134, 207, 0.36)',
              }}
            >
              {cat}
              <button
                type="button"
                aria-label={`Remove ${cat}`}
                onClick={() => onRemoveCategory('expense', cat)}
                className="cursor-pointer hover:opacity-75"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!catDraft.trim()) return;
            await onAddCategory('expense', catDraft.trim());
            setCatDraft('');
          }}
          className="flex max-w-md gap-2"
        >
          <Input
            placeholder="Add custom category (e.g. Stationery)"
            value={catDraft}
            onChange={(e) => setCatDraft(e.target.value)}
          />
          <Button type="submit" variant="secondary" icon={<Plus className="h-4 w-4" />}>
            Add
          </Button>
        </form>
      </Card>
    </div>
  );
}

function EditTransactionModal({
  tx,
  currency,
  expenseCategories,
  incomeCategories,
  onClose,
  onSave,
}: {
  tx: FinanceTransaction;
  currency: string;
  expenseCategories: string[];
  incomeCategories: string[];
  onClose: () => void;
  onSave: (patch: Partial<FinanceTransaction>) => Promise<void>;
}) {
  const [amount, setAmount] = useState(String(tx.amount));
  const [description, setDescription] = useState(tx.description ?? tx.title);
  const [category, setCategory] = useState(tx.category);
  const [date, setDate] = useState(tx.date);
  const [paymentMethod, setPaymentMethod] = useState(tx.paymentMethod ?? '');
  const [notes, setNotes] = useState(tx.notes ?? '');

  const cats = tx.type === 'income' ? incomeCategories : expenseCategories;

  return (
    <Modal open onClose={onClose} title="Edit Transaction">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await onSave({
            amount: Number(amount),
            description,
            title: description,
            category,
            date,
            paymentMethod: paymentMethod || undefined,
            notes,
          });
        }}
        className="space-y-3.5"
      >
        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel htmlFor="edit-tx-amt">Amount ({currency})</FieldLabel>
            <Input
              id="edit-tx-amt"
              type="number"
              min="0.01"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div>
            <FieldLabel htmlFor="edit-tx-date">Date</FieldLabel>
            <Input
              id="edit-tx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
        </div>
        <div>
          <FieldLabel htmlFor="edit-tx-desc">Description</FieldLabel>
          <Input
            id="edit-tx-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel htmlFor="edit-tx-cat">Category</FieldLabel>
            <Select
              id="edit-tx-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {!cats.includes(category) && <option value={category}>{category}</option>}
              {cats.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="edit-tx-pm">Payment Method</FieldLabel>
            <Select
              id="edit-tx-pm"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option value="">Not specified</option>
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div>
          <FieldLabel htmlFor="edit-tx-notes">Notes</FieldLabel>
          <Textarea
            id="edit-tx-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function EditGoalModal({
  goal,
  currency,
  onClose,
  onSave,
}: {
  goal: SavingsGoal;
  currency: string;
  onClose: () => void;
  onSave: (patch: Partial<SavingsGoal>) => Promise<void>;
}) {
  const [title, setTitle] = useState(goal.title);
  const [targetAmount, setTargetAmount] = useState(String(goal.targetAmount));
  const [deadline, setDeadline] = useState(goal.deadline ?? '');

  return (
    <Modal open onClose={onClose} title="Edit Savings Goal" maxWidthClass="max-w-md">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await onSave({
            title,
            targetAmount: Number(targetAmount),
            deadline: deadline || undefined,
          });
        }}
        className="space-y-3.5"
      >
        <div>
          <FieldLabel htmlFor="eg-title">Goal Name</FieldLabel>
          <Input
            id="eg-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>
        <div>
          <FieldLabel htmlFor="eg-target">Target ({currency})</FieldLabel>
          <Input
            id="eg-target"
            type="number"
            min="1"
            step="any"
            value={targetAmount}
            onChange={(e) => setTargetAmount(e.target.value)}
            required
          />
        </div>
        <div>
          <FieldLabel htmlFor="eg-date">Target Date</FieldLabel>
          <Input
            id="eg-date"
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Save Goal
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function EditContributionModal({
  contrib,
  currency,
  onClose,
  onSave,
}: {
  contrib: SavingsContribution;
  currency: string;
  onClose: () => void;
  onSave: (patch: Partial<SavingsContribution>) => Promise<void>;
}) {
  const [amount, setAmount] = useState(String(contrib.amount));
  const [date, setDate] = useState(contrib.date);
  const [notes, setNotes] = useState(contrib.notes ?? '');

  return (
    <Modal open onClose={onClose} title="Edit Savings Entry" maxWidthClass="max-w-md">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await onSave({
            amount: Number(amount),
            date,
            notes,
          });
        }}
        className="space-y-3.5"
      >
        <div>
          <FieldLabel htmlFor="ec-amount">Amount ({currency})</FieldLabel>
          <Input
            id="ec-amount"
            type="number"
            min="0.01"
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>
        <div>
          <FieldLabel htmlFor="ec-date">Date</FieldLabel>
          <Input
            id="ec-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>
        <div>
          <FieldLabel htmlFor="ec-notes">Note</FieldLabel>
          <Input
            id="ec-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Save Entry
          </Button>
        </div>
      </form>
    </Modal>
  );
}
