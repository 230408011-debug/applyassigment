import mongoose from 'mongoose';
import { toJSON } from './toJSON.js';
const schema = new mongoose.Schema({
  email: { type: String, required: true, trim: true, lowercase: true, match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a plausible email address'], unique: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['user', 'admin'], default: 'user', required: true }
}, { strict: true, timestamps: true, toJSON: { transform: toJSON } });
export default mongoose.model('User', schema);
