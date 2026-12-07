import { production } from '../config/environment.js';
import { changeAccountPassword, createAccount, signInAccount } from '../services/accounts.js';
import {
  activeSessions,
  profile,
  revokeRefreshToken,
  revokeOtherSession,
  rotateSession,
  sessionPayload,
} from '../services/sessions.js';
import { changePassword as passwordSchema, id, login, register } from '../validators/schemas.js';
import { parse, send } from '../utils/http.js';

const refreshCookie = 'spendwise_refresh';
const cookieOptions = {
  httpOnly: true,
  secure: production,
  sameSite: 'strict',
  path: '/api/v1/auth',
};

function sendSession(res, { user, grant }, status, message) {
  const { session, token } = grant;
  res.cookie(refreshCookie, token, { ...cookieOptions, maxAge: session.expiresAt - Date.now() });
  res.set('Cache-Control', 'no-store');
  send(res, sessionPayload(user, session), status, message);
}

function clearRefreshCookie(res) {
  res.clearCookie(refreshCookie, cookieOptions).set('Cache-Control', 'no-store');
}

export async function registerAccount(req, res) {
  sendSession(res, await createAccount(parse(register, req.body)), 201, 'Account created');
}

export async function signIn(req, res) {
  sendSession(res, await signInAccount(parse(login, req.body)));
}

export const refresh = async (req, res) =>
  sendSession(res, await rotateSession(req.cookies[refreshCookie]));

export async function signOut(req, res) {
  await revokeRefreshToken(req.cookies[refreshCookie]);
  clearRefreshCookie(res);
  send(res);
}

export const currentUser = (req, res) => send(res, profile(req.user));

export const listSessions = async (req, res) =>
  send(res, await activeSessions(req.user, req.sessionId));

export async function revokeSession(req, res) {
  await revokeOtherSession(req.user.id, parse(id, req.params.id), req.sessionId);
  send(res);
}

export async function changePassword(req, res) {
  await changeAccountPassword(req.user.id, parse(passwordSchema, req.body));
  clearRefreshCookie(res);
  send(res, null, 200, 'Password updated. Sign in again.');
}
