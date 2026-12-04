import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const content = [
  'PORT=3000', 'CLIENT_ORIGIN=http://localhost:5173',
  'MONGODB_URI=mongodb://127.0.0.1:27017/readinglist11',
  `JWT_SECRET=${randomBytes(32).toString('hex')}`, 'JWT_EXPIRES_IN=1h',
  `SEED_PASSWORD=${randomBytes(18).toString('base64url')}`, 'ADMIN_EMAIL=admin@example.com',
  `ADMIN_PASSWORD=${randomBytes(18).toString('base64url')}`, ''
].join('\n');
try {
  writeFileSync('.env', content, { flag: 'wx', mode: 0o600 });
  console.log('Created a private local .env. Read its seed/admin passwords locally; they are not printed or committed.');
} catch (error) {
  console.error(error.code === 'EEXIST' ? '.env already exists; it was kept unchanged.' : 'Could not create the local environment file.');
  process.exitCode = 1;
}
