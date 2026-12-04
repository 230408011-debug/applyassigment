import mongoose from 'mongoose';
import { connectDatabase } from './db.js';
import { createAdmin } from './lib/admin.js';
try {
  if (!process.env.ADMIN_PASSWORD) throw new Error('ADMIN_PASSWORD is required; set it in your local environment');
  if (!process.env.ADMIN_EMAIL) throw new Error('ADMIN_EMAIL is required');
  await connectDatabase(); await createAdmin(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
  console.log('Administrator account saved.');
} catch (error) { console.error('seed-admin failed:', error.message); process.exitCode = 1; }
finally { await mongoose.disconnect(); }
