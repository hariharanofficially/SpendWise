import { databaseReady } from '../config/database.js';
import { HttpError, send } from '../utils/http.js';

export async function healthCheck(_req, res) {
  if (!(await databaseReady())) throw new HttpError(503, 'Database unavailable.');
  res.set('Cache-Control', 'no-store');
  send(res, { status: 'ok' });
}
