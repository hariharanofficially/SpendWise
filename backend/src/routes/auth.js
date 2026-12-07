import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate } from '../middleware/authenticate.js';
import { verifyOrigin } from '../middleware/origin.js';
import { HttpError } from '../utils/http.js';
import * as controller from '../controllers/auth.js';

export const auth = Router();

const throttle = rateLimit({
  windowMs: 15 * 60_000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler() {
    throw new HttpError(429, 'Too many sign-in attempts. Try again later.');
  },
});

auth.post('/register', verifyOrigin, throttle, controller.registerAccount);
auth.post('/login', verifyOrigin, throttle, controller.signIn);
auth.post('/refresh', verifyOrigin, controller.refresh);
auth.post('/logout', verifyOrigin, controller.signOut);
auth.get('/me', authenticate, controller.currentUser);
auth.get('/sessions', authenticate, controller.listSessions);
auth.delete('/sessions/:id', authenticate, controller.revokeSession);
auth.put('/change-password', authenticate, controller.changePassword);
