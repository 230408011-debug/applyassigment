import mongoose from 'mongoose';
import { authConfig } from './auth-config.js';
import { connectDatabase } from './db.js';
import { createApp } from './server.js';
try {
  authConfig();
  await connectDatabase();
  const port = process.env.PORT || 3000;
  const server = createApp().listen(port, () => console.log(`Reading List API listening on ${port}; database and indexes ready.`));
  server.on('error', async (error) => { console.error('Cannot listen:', error.name); await mongoose.disconnect(); process.exitCode = 1; });
  async function shutdown() { await new Promise((resolve) => server.close(resolve)); await mongoose.disconnect(); }
  process.once('SIGTERM', shutdown); process.once('SIGINT', shutdown);
} catch (error) {
  console.error('Cannot start API:', error.message); await mongoose.disconnect(); process.exitCode = 1;
}
