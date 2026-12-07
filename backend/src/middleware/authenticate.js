import { verifyAccessToken } from '../services/sessions.js';

export async function authenticate(req, _res, next) {
  const bearer = req.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  const { user, sessionId } = await verifyAccessToken(bearer);
  req.user = user;
  req.sessionId = sessionId;
  next();
}
