import bcrypt from 'bcrypt';
import User from '../models/User.js';
import { validatePassword } from '../passwords.js';
// Called only by the seed scripts, never by an HTTP route.
export async function createAdmin(email, password) {
  validatePassword(password);
  if (typeof email !== 'string') throw new Error('ADMIN_EMAIL is required');
  email = email.trim().toLowerCase();
  const user = await User.findOne({ email }) || new User({ email });
  user.role = 'admin'; user.passwordHash = await bcrypt.hash(password, 12);
  await user.save(); return user;
}
