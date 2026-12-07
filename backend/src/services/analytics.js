import { Category } from '../models/index.js';
import { monthRange, shiftDay, shiftMonth } from '../utils/dates.js';
import { budgetsFor, listTransactions, summarize, transactionFilter } from './ledger.js';

export async function categoryTotals(userId, range) {
  const rows = await summarize(userId, range, 'category', true);
  const categories = await Category.find({ userId, _id: { $in: rows.map((row) => row.key) } })
    .select('name color icon')
    .lean();
  const byId = new Map(categories.map((item) => [String(item._id), item]));
  return rows
    .map((row) => ({ ...byId.get(row.key), amountPaise: row.amountPaise, count: row.count }))
    .sort((a, b) => b.amountPaise - a.amountPaise);
}
export function totals(rows) {
  const incomePaise = rows.find((row) => row.type === 'income')?.amountPaise ?? 0;
  const expensePaise = rows.find((row) => row.type === 'expense')?.amountPaise ?? 0;
  return {
    incomePaise,
    expensePaise,
    savingsPaise: incomePaise - expensePaise,
    count: rows.reduce((sum, row) => sum + row.count, 0),
  };
}
export async function trend(userId, range, unit) {
  const rows = await summarize(userId, range, unit);
  const groups = Map.groupBy(rows, (row) => row.key);
  const values = [];
  const first = unit === 'day' ? range.from : range.from.slice(0, 7);
  const last = unit === 'day' ? range.to : range.to.slice(0, 7);
  const shift = unit === 'day' ? shiftDay : shiftMonth;
  for (let key = first; key <= last; key = shift(key, 1))
    values.push({ key, ...totals(groups.get(key) ?? []) });
  return values;
}

export async function dashboardOverview(userId, month) {
  const [all, current, budgets] = await Promise.all([
    summarize(userId),
    summarize(userId, monthRange(month)),
    budgetsFor(userId, month),
  ]);
  const monthly = totals(current);
  const overall = budgets.find((item) => !item.categoryId);
  return {
    month,
    balancePaise: totals(all).savingsPaise,
    ...monthly,
    savingsPercent: monthly.incomePaise ? (monthly.savingsPaise / monthly.incomePaise) * 100 : null,
    budgetPaise: overall?.limitPaise ?? null,
    remainingBudgetPaise: overall?.remainingPaise ?? null,
    budgets,
  };
}

export async function dashboardSeries(userId, month) {
  const range = monthRange(month);
  const [daily, monthly] = await Promise.all([
    trend(userId, range, 'day'),
    trend(userId, { from: shiftMonth(month, -5) + '-01', to: range.to }, 'month'),
  ]);
  return { daily, monthly };
}

export function recentTransactions(userId, month) {
  return listTransactions(transactionFilter(userId, monthRange(month))).limit(5);
}

export async function reportOverview(userId, dates) {
  const [monthly, categories, summary] = await Promise.all([
    trend(userId, dates, 'month'),
    categoryTotals(userId, dates),
    summarize(userId, dates),
  ]);
  const normalized = totals(summary);
  const days = (new Date(dates.to) - new Date(dates.from)) / 86_400_000 + 1;
  return {
    monthly,
    ...normalized,
    averageDailyPaise: Math.round(normalized.expensePaise / days),
    highestCategory: categories[0] ?? null,
  };
}
