import mongoose from 'mongoose';
import { connectDatabase } from './db.js';
import { createApp } from './app.js';

try {
  await connectDatabase();
  const port = process.env.PORT || 3000;
  const server = createApp().listen(port, () => console.log(`Reading List API listening on ${port}; MongoDB and indexes ready.`));
  async function shutdown() {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
  }
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
} catch (error) {
  console.error('Cannot start API: MongoDB connection or index initialization failed. Check MONGODB_URI and Docker.', error.message);
  await mongoose.disconnect();
  process.exitCode = 1;
}
