import {
  formatCurrency,
  type CategoryBreakdownItem,
  type DailySeriesPoint,
  type MonthlyHistoryPoint,
  type MonthlySavingsHistoryPoint,
} from '../../data/treasuryCalculations';

const CATEGORY_PALETTE = [
  '#B8D4E8', // Powder blue
  '#9B86CF', // Muted lavender
  '#D8A7B8', // Dusty pink
  '#F0DE8A', // Pale starlight
  '#7FB5B5', // Sea-mist teal
  '#E5B89B', // Warm apricot cream
  '#8FA8DC', // Galaxy blue
  '#C9A0DC', // Soft orchid
  '#A8CBB7', // Sage
  '#D4C6A8', // Antique parchment
];

export function CategoryDistributionChart({
  items,
  totalSpent,
  currency,
}: {
  items: CategoryBreakdownItem[];
  totalSpent: number;
  currency: string;
}) {
  if (items.length === 0 || totalSpent <= 0) {
    return (
      <div className="flex h-48 items-center justify-center text-center text-sm" style={{ color: 'var(--text-muted)' }}>
        Log expenses in this month to view category distribution.
      </div>
    );
  }

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let offsetAcc = 0;

  return (
    <div className="grid items-center gap-5 sm:grid-cols-[160px_1fr]">
      <div className="relative mx-auto flex h-40 w-40 items-center justify-center">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" aria-label="Category spending distribution chart">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth="16"
          />
          {items.map((item, idx) => {
            const fraction = item.amount / totalSpent;
            const dash = fraction * circumference;
            const dashOffset = -offsetAcc;
            offsetAcc += dash;
            const color = CATEGORY_PALETTE[idx % CATEGORY_PALETTE.length];
            return (
              <circle
                key={item.category}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={color}
                strokeWidth="16"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={dashOffset}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
            Total Spent
          </span>
          <span className="mt-0.5 text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
            {formatCurrency(totalSpent, currency)}
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        {items.slice(0, 7).map((item, idx) => {
          const color = CATEGORY_PALETTE[idx % CATEGORY_PALETTE.length];
          return (
            <div key={item.category} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2 font-medium" style={{ color: 'var(--text-primary)' }}>
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
                  {item.category}
                </span>
                <span style={{ color: 'var(--text-secondary)' }}>
                  {formatCurrency(item.amount, currency)}{' '}
                  <span style={{ color: 'var(--text-muted)' }}>({item.percent}%)</span>
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--bg-input)' }}>
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.max(3, item.percent)}%`, background: color }}
                />
              </div>
            </div>
          );
        })}
        {items.length > 7 && (
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            +{items.length - 7} more categories in Transactions ledger
          </p>
        )}
      </div>
    </div>
  );
}

export function DailySpendingChart({
  series,
  dailyBudget,
  currency,
}: {
  series: DailySeriesPoint[];
  dailyBudget: number;
  currency: string;
}) {
  const hasAny = series.some((d) => d.spent > 0);
  if (!hasAny) {
    return (
      <div className="flex h-48 items-center justify-center text-center text-sm" style={{ color: 'var(--text-muted)' }}>
        Daily spending bars will appear here as expenses are recorded this month.
      </div>
    );
  }

  const maxSpent = Math.max(dailyBudget * 1.15, ...series.map((d) => d.spent), 1);
  const chartW = 560;
  const chartH = 170;
  const padL = 8;
  const padR = 8;
  const padT = 14;
  const padB = 24;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const barStep = plotW / series.length;
  const barW = Math.max(5, barStep - 4);

  const budgetY =
    dailyBudget > 0 ? padT + plotH - (dailyBudget / maxSpent) * plotH : null;

  return (
    <div className="space-y-2">
      <svg
        viewBox={`0 0 ${chartW} ${chartH}`}
        className="w-full overflow-visible"
        role="img"
        aria-label="Daily spending throughout the month"
      >
        {/* Baseline */}
        <line
          x1={padL}
          y1={padT + plotH}
          x2={chartW - padR}
          y2={padT + plotH}
          stroke="var(--border-subtle)"
          strokeWidth="1"
        />

        {/* Daily budget reference line */}
        {budgetY !== null && budgetY >= padT && (
          <g>
            <line
              x1={padL}
              y1={budgetY}
              x2={chartW - padR}
              y2={budgetY}
              stroke="var(--accent-primary)"
              strokeWidth="1.2"
              strokeDasharray="4 4"
              opacity="0.7"
            />
            <text
              x={chartW - padR}
              y={Math.max(10, budgetY - 4)}
              textAnchor="end"
              fontSize="9.5"
              fill="var(--accent-primary)"
              opacity="0.9"
            >
              Daily allowance {formatCurrency(dailyBudget, currency)}
            </text>
          </g>
        )}

        {series.map((point, idx) => {
          const barH = point.spent > 0 ? Math.max(3, (point.spent / maxSpent) * plotH) : 0;
          const x = padL + idx * barStep + (barStep - barW) / 2;
          const y = padT + plotH - barH;
          const over = dailyBudget > 0 && point.spent > dailyBudget;
          const showLabel = point.day === 1 || point.day % 5 === 0 || point.day === series.length;

          return (
            <g key={point.dateKey}>
              {point.spent > 0 && (
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={barH}
                  rx="2.5"
                  fill={over ? 'var(--accent-blush)' : 'var(--accent-primary)'}
                  opacity={over ? 0.92 : 0.85}
                >
                  <title>
                    {point.dateKey}: {formatCurrency(point.spent, currency)}
                  </title>
                </rect>
              )}
              {showLabel && (
                <text
                  x={x + barW / 2}
                  y={chartH - 6}
                  textAnchor="middle"
                  fontSize="9"
                  fill="var(--text-muted)"
                >
                  {point.day}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center gap-4 text-[11px]" style={{ color: 'var(--text-muted)' }}>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs" style={{ background: 'var(--accent-primary)' }} /> Within daily allowance
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs" style={{ background: 'var(--accent-blush)' }} /> Above daily allowance
        </span>
      </div>
    </div>
  );
}

export function MonthlyHistoryChart({
  history,
  currency,
  showIncome,
}: {
  history: MonthlyHistoryPoint[];
  currency: string;
  showIncome: boolean;
}) {
  const hasAny = history.some((m) => m.spent > 0 || (showIncome && m.income > 0));
  if (!hasAny) {
    return (
      <div className="flex h-44 items-center justify-center text-center text-sm" style={{ color: 'var(--text-muted)' }}>
        Monthly spending history will populate once transactions are logged.
      </div>
    );
  }

  const maxVal = Math.max(
    ...history.map((m) => Math.max(m.spent, showIncome ? m.income : 0)),
    1
  );
  const chartW = 520;
  const chartH = 165;
  const padT = 18;
  const padB = 26;
  const plotH = chartH - padT - padB;
  const groupW = chartW / history.length;

  return (
    <div className="space-y-2">
      <svg
        viewBox={`0 0 ${chartW} ${chartH}`}
        className="w-full overflow-visible"
        role="img"
        aria-label={showIncome ? 'Income versus expenditure by month' : 'Monthly spending history'}
      >
        <line
          x1="8"
          y1={padT + plotH}
          x2={chartW - 8}
          y2={padT + plotH}
          stroke="var(--border-subtle)"
          strokeWidth="1"
        />
        {history.map((m, idx) => {
          const centerX = idx * groupW + groupW / 2;
          const spentH = m.spent > 0 ? Math.max(3, (m.spent / maxVal) * plotH) : 0;
          const incomeH = showIncome && m.income > 0 ? Math.max(3, (m.income / maxVal) * plotH) : 0;
          const barW = showIncome ? 16 : 26;

          return (
            <g key={m.monthKey}>
              {showIncome && incomeH > 0 && (
                <rect
                  x={centerX - barW - 2}
                  y={padT + plotH - incomeH}
                  width={barW}
                  height={incomeH}
                  rx="3"
                  fill="var(--accent-primary)"
                >
                  <title>
                    {m.label} Income: {formatCurrency(m.income, currency)}
                  </title>
                </rect>
              )}
              {spentH > 0 && (
                <rect
                  x={showIncome ? centerX + 2 : centerX - barW / 2}
                  y={padT + plotH - spentH}
                  width={barW}
                  height={spentH}
                  rx="3"
                  fill="var(--accent-arcane)"
                >
                  <title>
                    {m.label} Spending: {formatCurrency(m.spent, currency)}
                  </title>
                </rect>
              )}
              {(m.spent > 0 || (showIncome && m.income > 0)) && (
                <text
                  x={centerX}
                  y={padT + plotH - Math.max(spentH, incomeH) - 5}
                  textAnchor="middle"
                  fontSize="9"
                  fill="var(--text-secondary)"
                >
                  {formatCurrency(m.spent, currency)}
                </text>
              )}
              <text
                x={centerX}
                y={chartH - 6}
                textAnchor="middle"
                fontSize="9.5"
                fill="var(--text-muted)"
              >
                {m.label.split(' ')[0]}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center gap-4 text-[11px]" style={{ color: 'var(--text-muted)' }}>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs" style={{ background: 'var(--accent-arcane)' }} /> Monthly Expenses
        </span>
        {showIncome && (
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs" style={{ background: 'var(--accent-primary)' }} /> Monthly Income
          </span>
        )}
      </div>
    </div>
  );
}

export function SavingsHistoryChart({
  history,
  monthlyTarget,
  currency,
}: {
  history: MonthlySavingsHistoryPoint[];
  monthlyTarget: number;
  currency: string;
}) {
  const hasAny = history.some((m) => m.saved > 0);
  if (!hasAny) {
    return (
      <div className="flex h-40 items-center justify-center text-center text-sm" style={{ color: 'var(--text-muted)' }}>
        Record a savings entry to see your monthly savings progression.
      </div>
    );
  }

  const maxVal = Math.max(monthlyTarget, ...history.map((m) => m.saved), 1);
  const chartW = 520;
  const chartH = 155;
  const padT = 18;
  const padB = 26;
  const plotH = chartH - padT - padB;
  const groupW = chartW / history.length;
  const targetY = monthlyTarget > 0 ? padT + plotH - (monthlyTarget / maxVal) * plotH : null;

  return (
    <svg
      viewBox={`0 0 ${chartW} ${chartH}`}
      className="w-full overflow-visible"
      role="img"
      aria-label="Historical monthly savings progression"
    >
      <line
        x1="8"
        y1={padT + plotH}
        x2={chartW - 8}
        y2={padT + plotH}
        stroke="var(--border-subtle)"
        strokeWidth="1"
      />
      {targetY !== null && targetY >= padT && (
        <g>
          <line
            x1="8"
            y1={targetY}
            x2={chartW - 8}
            y2={targetY}
            stroke="var(--accent-primary)"
            strokeWidth="1.2"
            strokeDasharray="4 4"
            opacity="0.7"
          />
          <text x={chartW - 8} y={Math.max(10, targetY - 4)} textAnchor="end" fontSize="9.5" fill="var(--accent-primary)">
            Target {formatCurrency(monthlyTarget, currency)}
          </text>
        </g>
      )}
      {history.map((m, idx) => {
        const centerX = idx * groupW + groupW / 2;
        const barH = m.saved > 0 ? Math.max(4, (m.saved / maxVal) * plotH) : 0;
        return (
          <g key={m.monthKey}>
            {barH > 0 && (
              <rect
                x={centerX - 14}
                y={padT + plotH - barH}
                width={28}
                height={barH}
                rx="3"
                fill="var(--accent-primary)"
                opacity="0.88"
              >
                <title>
                  {m.label}: {formatCurrency(m.saved, currency)} saved
                </title>
              </rect>
            )}
            {m.saved > 0 && (
              <text
                x={centerX}
                y={padT + plotH - barH - 5}
                textAnchor="middle"
                fontSize="9"
                fill="var(--text-secondary)"
              >
                {formatCurrency(m.saved, currency)}
              </text>
            )}
            <text
              x={centerX}
              y={chartH - 6}
              textAnchor="middle"
              fontSize="9.5"
              fill="var(--text-muted)"
            >
              {m.label.split(' ')[0]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
