import express from 'express';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { courseRoutes } from './routes/courses.js';
import { taskRoutes } from './routes/tasks.js';
import { InputError } from './validation.js';
const build = fileURLToPath(new URL('../client/dist/', import.meta.url));
export function createApp(db) {
  const app = express(); app.disable('x-powered-by'); app.use(express.json({ limit: '32kb' }));
  app.use('/api/courses', courseRoutes(db)); app.use('/api/tasks', taskRoutes(db));
  app.use('/api', (req, res) => res.status(404).json({ error: 'API route not found.' }));
  if (existsSync(build + '/index.html')) {
    app.use(express.static(build));
    app.get(/^\/(?!api(?:\/|$)).*/, (req, res) => res.sendFile(build + '/index.html'));
  }
  app.use((req, res) => res.status(404).json({ error: 'Route not found. Build the client first.' }));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof InputError) return res.status(400).json({ error: error.message, details: error.details });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body.' });
    if (error.status === 413) return res.status(413).json({ error: 'Request body is too large.' });
    if (error.code === 'SQLITE_CONSTRAINT' && /UNIQUE/.test(error.message)) return res.status(409).json({ error: 'This course code already exists.', details: { code: 'Choose a different course code.' } });
    if (error.code === 'SQLITE_CONSTRAINT' && /FOREIGN KEY/.test(error.message)) return res.status(409).json({ error: 'The course or its tasks changed. Reload and try again.' });
    console.error(error); res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });
  return app;
}
