import { openDatabase } from './db.js';
import { createApp } from './app.js';
try {
  const db = await openDatabase();
  const server = createApp(db).listen(process.env.PORT || 3000, '127.0.0.1', () => console.log(`StudyTrack: http://localhost:${process.env.PORT || 3000}`));
  server.on('error', async (error) => { console.error('Server failed:', error.message); await db.close(); process.exitCode = 1; });
  async function stop() { server.close(async () => { await db.close(); }); }
  process.once('SIGTERM', stop); process.once('SIGINT', stop);
} catch (error) { console.error('Cannot start StudyTrack:', error.message); process.exitCode = 1; }
