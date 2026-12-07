import { Router } from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { User, RefreshToken } from '../models/index.js';
import { createDefaultCategories } from '../services/default-categories.js';
import {
  authenticate,
  clearRefreshCookie,
  endSession,
  grantSession,
  prepareSession,
  profile,
  rotateSession,
  verifyOrigin,
} from '../services/sessions.js';
import { changePassword, id, login, register } from '../validators/schemas.js';
import { HttpError, parse, required, send } from '../utils/http.js';
import { config } from '../config/environment.js';

export const auth = Router();
const rounds = config.NODE_ENV === 'test' ? 4 : 12;
const dummyHash = await bcrypt.hash('SpendWise dummy credential 9', rounds);
const throttle = rateLimit({
  windowMs: 15 * 60_000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler() {
    throw new HttpError(429, 'Too many sign-in attempts. Try again later.');
  },
});
auth.post('/register', verifyOrigin, throttle, async (req, res) => {
  const { name, email, password } = parse(register, req.body);
  const passwordHash = await bcrypt.hash(password, rounds);
  const { user, grant } = await mongoose.connection.transaction(async (session) => {
    const [created] = await User.create([{ name, email, passwordHash }], { session });
    await createDefaultCategories(created.id, session);
    return { user: created, grant: await prepareSession(created, session) };
  });
  send(res, grantSession(res, user, grant), 201, 'Account created');
});
auth.post('/login', verifyOrigin, throttle, async (req, res) => {
  const { email, password } = parse(login, req.body);
  const user = await User.findOne({ email }).select('+passwordHash +passwordVersion');
  const valid = await bcrypt.compare(password, user?.passwordHash ?? dummyHash);
  if (!user || !valid) throw new HttpError(401, 'Email or password is incorrect.');
  send(res, grantSession(res, user, await prepareSession(user)));
});
auth.post('/refresh', verifyOrigin, async (req, res) => send(res, await rotateSession(req, res)));
auth.post('/logout', verifyOrigin, async (req, res) => {
  await endSession(req, res);
  send(res);
});
auth.get('/me', authenticate, (req, res) => send(res, profile(req.user)));
auth.get('/sessions', authenticate, async (req, res) => {
  const rows = await RefreshToken.find({
    userId: req.user.id,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
    passwordVersion: req.user.passwordVersion,
  })
    .sort({ createdAt: -1 })
    .select('_id createdAt expiresAt')
    .lean();
  send(
    res,
    rows.map((row) => ({ ...row, current: String(row._id) === req.sessionId })),
  );
});
auth.delete('/sessions/:id', authenticate, async (req, res) => {
  const sessionId = parse(id, req.params.id);
  if (sessionId === req.sessionId)
    throw new HttpError(409, 'Use Sign out to end this browser session.');
  required(
    await RefreshToken.findOneAndUpdate(
      {
        _id: sessionId,
        userId: req.user.id,
        revokedAt: null,
        expiresAt: { $gt: new Date() },
      },
      { $set: { revokedAt: new Date() } },
    ),
  );
  send(res);
});
auth.put('/change-password', authenticate, async (req, res) => {
  const { currentPassword, password } = parse(changePassword, req.body);
  const user = await User.findById(req.user.id).select('+passwordHash +passwordVersion');
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash)))
    throw new HttpError(400, 'Current password is incorrect.');
  const passwordHash = await bcrypt.hash(password, rounds);
  await mongoose.connection.transaction(async (session) => {
    const result = await User.updateOne(
      { _id: user.id, passwordVersion: user.passwordVersion },
      { $set: { passwordHash }, $inc: { passwordVersion: 1 } },
      { session },
    );
    if (!result.modifiedCount)
      throw new HttpError(409, 'Password changed in another session. Sign in again.');
    await RefreshToken.updateMany(
      { userId: user.id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
      { session },
    );
  });
  clearRefreshCookie(res);
  send(res, null, 200, 'Password updated. Sign in again.');
});
