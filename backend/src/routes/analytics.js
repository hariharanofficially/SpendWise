import { Router } from 'express';
import * as controller from '../controllers/analytics.js';

export const dashboard = Router();
export const reports = Router();

dashboard.get('/summary', controller.dashboardSummary);
dashboard.get('/trends', controller.dashboardTrends);
dashboard.get('/categories', controller.dashboardCategories);
dashboard.get('/recent-transactions', controller.dashboardRecent);
reports.get('/monthly', controller.reportSummary);
reports.get('/categories', controller.reportCategories);
reports.get('/income-expense', controller.reportIncomeExpense);
reports.get('/savings', controller.reportSavings);
reports.get('/export', controller.exportReport);
