import { config } from '../config/environment.js';
import { HttpError } from '../utils/http.js';

const allowedOrigins = new Set(config.CLIENT_ORIGINS);
const originError = () => new HttpError(403, 'Request origin is not allowed.');

export const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    callback(originError());
  },
  credentials: true,
};

export function verifyOrigin(req, _res, next) {
  if (!allowedOrigins.has(req.get('origin'))) return next(originError());
  next();
}
