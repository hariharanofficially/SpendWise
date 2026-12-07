import { Router } from 'express';
import * as controller from '../controllers/ledger.js';

export const transactions = Router();
export const categories = Router();
export const budgets = Router();

transactions.get('/export', controller.exportTransactions);
transactions.get('/', controller.listTransactionsPage);
transactions.get('/:id', controller.getTransaction);
transactions.post('/', controller.addTransaction);
transactions.put('/:id', controller.editTransaction);
transactions.delete('/:id', controller.deleteTransaction);
categories.get('/', controller.listCategories);
categories.get('/:id', controller.getCategory);
categories.post('/', controller.addCategory);
categories.put('/:id', controller.editCategory);
categories.delete('/:id', controller.deleteCategory);
budgets.get('/', controller.listBudgets);
budgets.get('/:id', controller.getBudget);
budgets.post('/', controller.addBudget);
budgets.put('/:id', controller.editBudget);
budgets.delete('/:id', controller.deleteBudget);
