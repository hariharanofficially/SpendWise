import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { auth } from './auth.js';
import { users } from './users.js';
import { budgets, categories, transactions } from './ledger.js';
import { dashboard, reports } from './analytics.js';

export const apiRouter = Router();
apiRouter.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
apiRouter.use('/auth', auth);
for (const [path, router] of Object.entries({
  users,
  transactions,
  categories,
  budgets,
  dashboard,
  reports,
})) {
  apiRouter.use('/' + path, authenticate, router);
}
