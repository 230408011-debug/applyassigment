import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { authConfig } from '../auth-config.js';
export function unauthorized(res) {
  return res.set('WWW-Authenticate', 'Bearer').status(401).json({ error: 'Authentication required' });
}
export async function requireAuth(req, res, next) {
  const header = req.get('Authorization');
  const match = typeof header === 'string' && /^Bearer\s+(\S+)$/i.exec(header);
  if (!match) return unauthorized(res);
  let payload;
  try {
    payload = jwt.verify(match[1], authConfig().secret, { algorithms: ['HS256'] });
  } catch (error) {
    if (['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) return unauthorized(res);
    return next(error);
  }
  if (typeof payload !== 'object' || !mongoose.isObjectIdOrHexString(payload.sub) || !['user', 'admin'].includes(payload.role)) return unauthorized(res);
  try {
    const user = await User.findById(payload.sub);
    if (!user) return unauthorized(res);
    req.user = user; // Use the current database role, not a stale client claim.
    next();
  } catch (error) { next(error); }
}
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ error: 'This action requires an administrator' });
    next();
  };
}
