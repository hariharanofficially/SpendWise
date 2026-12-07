import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { config } from './config/environment.js';
import { apiRouter } from './routes/index.js';
import { corsOptions } from './middleware/origin.js';
import { HttpError } from './utils/http.js';
import { healthCheck } from './controllers/health.js';
import { errorHandler } from './middleware/error-handler.js';

export const app = express();
app.disable('x-powered-by');
app.set('trust proxy', config.TRUST_PROXY_HOPS);
app.use(helmet(), cors(corsOptions), express.json({ limit: '32kb' }), cookieParser());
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
app.use('/api/v1', apiRouter);
app.use(() => {
  throw new HttpError(404, 'Endpoint not found.');
});
app.use(errorHandler);
