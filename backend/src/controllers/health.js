import mongoose from 'mongoose';
import { HttpError, send } from '../utils/http.js';

export async function healthCheck(_req, res) {
  if (mongoose.connection.readyState !== 1) throw new HttpError(503, 'Database unavailable.');
  try {
    await mongoose.connection.db.command({ ping: 1 }, { timeoutMS: 1200 });
  } catch {
    throw new HttpError(503, 'Database unavailable.');
  }
  res.set('Cache-Control', 'no-store');
  send(res, { status: 'ok' });
}
