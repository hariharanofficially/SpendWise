import { Category } from '../models/index.js';
import { shiftDay, shiftMonth } from '../utils/dates.js';
import { summarize } from './ledger.js';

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
