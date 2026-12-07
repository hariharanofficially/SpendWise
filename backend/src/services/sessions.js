import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config/environment.js';
import { RefreshToken, User } from '../models/index.js';
import { HttpError, required } from '../utils/http.js';

const lifetime = 30 * 24 * 60 * 60 * 1000;
const hash = (value) => createHash('sha256').update(value).digest('hex');
const randomToken = () => randomBytes(48).toString('base64url');
const expired = () => new HttpError(401, 'Your session expired. Sign in again.');
export const profile = ({ _id, name, email, currency, theme, timezone, createdAt, updatedAt }) => ({
  _id,
  name,
  email,
  currency,
  theme,
  timezone,
  createdAt,
  updatedAt,
});

export function sessionPayload(user, session) {
  return {
    user: profile(user),
    accessToken: jwt.sign({ sid: session.id, pv: user.passwordVersion }, config.JWT_SECRET, {
      subject: user.id,
      issuer: 'spendwise',
      audience: 'spendwise-web',
      algorithm: 'HS256',
      expiresIn: '10m',
    }),
  };
}
export async function prepareSession(user, dbSession) {
  const token = randomToken();
  const [session] = await RefreshToken.create(
    [
      {
        userId: user.id,
        tokenHash: hash(token),
        expiresAt: new Date(Date.now() + lifetime),
        passwordVersion: user.passwordVersion,
      },
    ],
    { session: dbSession },
  );
  return { session, token };
}
export async function rotateSession(previous) {
  if (!previous) throw expired();
  const token = randomToken();
  // Compare and replace in one database operation so overlapping refreshes cannot reuse a token.
  const session = await RefreshToken.findOneAndUpdate(
    { tokenHash: hash(previous), revokedAt: null, expiresAt: { $gt: new Date() } },
    { $set: { tokenHash: hash(token) } },
    { returnDocument: 'after' },
  );
  if (!session) throw expired();
  const user = await User.findById(session.userId).select('+passwordVersion');
  if (!user || user.passwordVersion !== session.passwordVersion) throw expired();
  return { user, grant: { session, token } };
}
export async function revokeRefreshToken(token) {
  if (token)
    await RefreshToken.updateOne(
      { tokenHash: hash(token), revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
}

export async function activeSessions(user, currentId) {
  const rows = await RefreshToken.find({
    userId: user.id,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
    passwordVersion: user.passwordVersion,
  })
    .sort({ createdAt: -1 })
    .select('_id createdAt expiresAt')
    .lean();
  return rows.map((row) => ({ ...row, current: String(row._id) === currentId }));
}

export async function revokeOtherSession(userId, sessionId, currentId) {
  if (sessionId === currentId)
    throw new HttpError(409, 'Use Sign out to end this browser session.');
  required(
    await RefreshToken.findOneAndUpdate(
      { _id: sessionId, userId, revokedAt: null, expiresAt: { $gt: new Date() } },
      { $set: { revokedAt: new Date() } },
    ),
  );
}

export async function verifyAccessToken(bearer) {
  let payload;
  try {
    payload = jwt.verify(bearer, config.JWT_SECRET, {
      issuer: 'spendwise',
      audience: 'spendwise-web',
      algorithms: ['HS256'],
    });
  } catch {
    throw expired();
  }
  const [user, session] = await Promise.all([
    User.findById(payload.sub).select('+passwordVersion'),
    RefreshToken.exists({
      _id: payload.sid,
      userId: payload.sub,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    }),
  ]);
  if (!user || !session || user.passwordVersion !== payload.pv) throw expired();
  return { user, sessionId: payload.sid };
}
