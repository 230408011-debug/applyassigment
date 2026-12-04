import { objectId } from '../lib/input.js';
export function validateId(req, res, next) {
  try { objectId(req.params.id); next(); } catch (error) { next(error); }
}
