import { z } from 'zod';
import { updateAccount } from '../services/accounts.js';
import { profile } from '../services/sessions.js';
import { name, theme } from '../validators/schemas.js';
import { parse, send } from '../utils/http.js';

export const getProfile = (req, res) => send(res, profile(req.user));

export const updateProfile = async (req, res) => {
  const values = parse(z.object({ name }), req.body);
  send(res, profile(await updateAccount(req.user.id, values)));
};

export const updatePreferences = async (req, res) => {
  const values = parse(z.object({ theme, currency: z.literal('INR').optional() }), req.body);
  send(res, profile(await updateAccount(req.user.id, values)));
};
