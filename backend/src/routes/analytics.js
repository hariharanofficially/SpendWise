import { Router } from 'express';
import { categoryTotals, totals, trend } from '../services/analytics.js';
import { budgetsFor, listTransactions, summarize, transactionFilter } from '../services/ledger.js';
import { parse, send } from '../utils/http.js';
import { monthRange, shiftMonth } from '../utils/dates.js';
import { csvHeaders, csvRow, rupees } from '../utils/csv.js';
import { reportRange, selectedMonth } from '../validators/schemas.js';

export const dashboard = Router();
export const reports = Router();
const selected = (req) => parse(selectedMonth, req.query);

dashboard.get('/summary', async (req, res) => {
  const month = selected(req);
  const [all, current, budgets] = await Promise.all([
    summarize(req.user.id),
    summarize(req.user.id, monthRange(month)),
    budgetsFor(req.user.id, month),
  ]);
  const monthly = totals(current);
  const overall = budgets.find((item) => !item.categoryId);
  send(res, {
    month,
    balancePaise: totals(all).savingsPaise,
    ...monthly,
    savingsPercent: monthly.incomePaise ? (monthly.savingsPaise / monthly.incomePaise) * 100 : null,
    budgetPaise: overall?.limitPaise ?? null,
    remainingBudgetPaise: overall?.remainingPaise ?? null,
    budgets,
  });
});
dashboard.get('/trends', async (req, res) => {
  const month = selected(req);
  const range = monthRange(month);
  const [daily, monthly] = await Promise.all([
    trend(req.user.id, range, 'day'),
    trend(req.user.id, { from: shiftMonth(month, -5) + '-01', to: range.to }, 'month'),
  ]);
  send(res, { daily, monthly });
});
dashboard.get('/categories', async (req, res) =>
  send(res, await categoryTotals(req.user.id, monthRange(selected(req)))),
);
dashboard.get('/recent-transactions', async (req, res) =>
  send(
    res,
    await listTransactions(transactionFilter(req.user.id, monthRange(selected(req)))).limit(5),
  ),
);

const range = (req) => parse(reportRange, req.query);
reports.get('/monthly', async (req, res) => {
  const dates = range(req);
  const [monthly, categories, summary] = await Promise.all([
    trend(req.user.id, dates, 'month'),
    categoryTotals(req.user.id, dates),
    summarize(req.user.id, dates),
  ]);
  const normalized = totals(summary);
  const days = (new Date(dates.to) - new Date(dates.from)) / 86_400_000 + 1;
  send(res, {
    monthly,
    ...normalized,
    averageDailyPaise: Math.round(normalized.expensePaise / days),
    highestCategory: categories[0] ?? null,
  });
});
reports.get('/categories', async (req, res) =>
  send(res, await categoryTotals(req.user.id, range(req))),
);
reports.get('/income-expense', async (req, res) =>
  send(res, await trend(req.user.id, range(req), 'month')),
);
reports.get('/savings', async (req, res) =>
  send(
    res,
    (await trend(req.user.id, range(req), 'month')).map(({ key, savingsPaise }) => ({
      key,
      savingsPaise,
    })),
  ),
);
reports.get('/export', async (req, res) => {
  const rows = await trend(req.user.id, range(req), 'month');
  csvHeaders(res, 'spendwise-report').send(
    '\uFEFF' +
      csvRow(['Month', 'Income (INR)', 'Expense (INR)', 'Savings (INR)', 'Transactions']) +
      rows
        .map((row) =>
          csvRow([
            row.key,
            rupees(row.incomePaise),
            rupees(row.expensePaise),
            rupees(row.savingsPaise),
            row.count,
          ]),
        )
        .join(''),
  );
});
