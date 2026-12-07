import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config, production } from '../config/environment.js';
import { RefreshToken, User } from '../models/index.js';
import { HttpError } from '../utils/http.js';

const name = 'spendwise_refresh';
const cookie = { httpOnly: true, secure: production, sameSite: 'strict', path: '/api/v1/auth' };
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

export function grantSession(res, user, { session, token }) {
  res.cookie(name, token, { ...cookie, maxAge: session.expiresAt - Date.now() });
  res.set('Cache-Control', 'no-store');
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
export function verifyOrigin(req, _res, next) {
  const origin = req.get('origin');
  if (!config.CLIENT_ORIGINS.includes(origin))
    return next(new HttpError(403, 'Request origin is not allowed.'));
  next();
}
export async function rotateSession(req, res) {
  const previous = req.cookies[name];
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
  return grantSession(res, user, { session, token });
}
export async function endSession(req, res) {
  const token = req.cookies[name];
  if (token)
    await RefreshToken.updateOne(
      { tokenHash: hash(token), revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  clearRefreshCookie(res);
}
export function clearRefreshCookie(res) {
  res.clearCookie(name, cookie).set('Cache-Control', 'no-store');
}
export async function authenticate(req, _res, next) {
  const bearer = req.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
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
  req.user = user;
  req.sessionId = payload.sid;
  next();
}
