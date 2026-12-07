import {
  categoryTotals,
  dashboardOverview,
  dashboardSeries,
  recentTransactions,
  reportOverview,
  trend,
} from '../services/analytics.js';
import { parse, send } from '../utils/http.js';
import { monthRange } from '../utils/dates.js';
import { csvHeaders, csvRow, rupees } from '../utils/csv.js';
import { reportRange, selectedMonth } from '../validators/schemas.js';

const selected = (req) => parse(selectedMonth, req.query);

const range = (req) => parse(reportRange, req.query);

export const dashboardSummary = async (req, res) =>
  send(res, await dashboardOverview(req.user.id, selected(req)));

export const dashboardTrends = async (req, res) =>
  send(res, await dashboardSeries(req.user.id, selected(req)));

export const dashboardCategories = async (req, res) =>
  send(res, await categoryTotals(req.user.id, monthRange(selected(req))));

export const dashboardRecent = async (req, res) =>
  send(res, await recentTransactions(req.user.id, selected(req)));

export const reportSummary = async (req, res) =>
  send(res, await reportOverview(req.user.id, range(req)));

export const reportCategories = async (req, res) =>
  send(res, await categoryTotals(req.user.id, range(req)));

export const reportIncomeExpense = async (req, res) =>
  send(res, await trend(req.user.id, range(req), 'month'));

export const reportSavings = async (req, res) =>
  send(
    res,
    (await trend(req.user.id, range(req), 'month')).map(({ key, savingsPaise }) => ({
      key,
      savingsPaise,
    })),
  );

export const exportReport = async (req, res) => {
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
};
