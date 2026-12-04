import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { config } from './config/environment.js';
import { auth } from './routes/auth.js';
import { users } from './routes/users.js';
import { budgets, categories, transactions } from './routes/ledger.js';
import { dashboard, reports } from './routes/analytics.js';
import { authenticate } from './services/sessions.js';
import { HttpError } from './utils/http.js';
import { healthCheck } from './controllers/health.js';
import { errorHandler } from './middleware/error-handler.js';

export const app = express();
app.disable('x-powered-by');
app.set('trust proxy', config.TRUST_PROXY_HOPS);
app.use(
  helmet(),
  cors({
    origin(origin, callback) {
      if (!origin || config.CLIENT_ORIGINS.includes(origin)) return callback(null, true);
      callback(new HttpError(403, 'Request origin is not allowed.'));
    },
    credentials: true,
  }),
  express.json({ limit: '32kb' }),
  cookieParser(),
);
if (config.NODE_ENV !== 'test')
  app.use(
    morgan(
      (tokens, req, res) =>
        [
          tokens.method(req, res),
          req.path,
          tokens.status(req, res),
          tokens['response-time'](req, res) + ' ms',
        ].join(' '),
      { skip: (req) => req.path === '/health' },
    ),
  );
app.get('/health', healthCheck);
const api = express.Router();
api.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
api.use('/auth', auth);
for (const [path, router] of Object.entries({
  users,
  transactions,
  categories,
  budgets,
  dashboard,
  reports,
}))
  api.use('/' + path, authenticate, router);
app.use('/api/v1', api);
app.use(() => {
  throw new HttpError(404, 'Endpoint not found.');
});
app.use(errorHandler);
