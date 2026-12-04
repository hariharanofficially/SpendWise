import { Router } from 'express';
import { z } from 'zod';
import { User } from '../models/index.js';
import { profile } from '../services/sessions.js';
import { name, theme } from '../validators/schemas.js';
import { parse, send } from '../utils/http.js';
export const users = Router();
users.get('/profile', (req, res) => send(res, profile(req.user)));
users.put('/profile', async (req, res) => {
  const values = parse(z.object({ name }), req.body);
  send(
    res,
    profile(await User.findByIdAndUpdate(req.user.id, values, { returnDocument: 'after' })),
  );
});
users.put('/preferences', async (req, res) => {
  const values = parse(z.object({ theme, currency: z.literal('INR').optional() }), req.body);
  send(
    res,
    profile(await User.findByIdAndUpdate(req.user.id, values, { returnDocument: 'after' })),
  );
});
