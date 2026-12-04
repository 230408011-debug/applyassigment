import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import User from './models/User.js';
import { validatePassword } from './passwords.js';
import { createAdmin } from './lib/admin.js';
import { connectDatabase } from './db.js';
import Author from './models/Author.js';
import Book from './models/Book.js';

try {
  const password = process.env.SEED_PASSWORD;
  if (!password) throw new Error('SEED_PASSWORD is required in the local environment');
  validatePassword(password);
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@example.com').trim().toLowerCase();
  if (['reader1@example.com', 'reader2@example.com'].includes(adminEmail)) throw new Error('ADMIN_EMAIL must differ from the normal seed users');
  await connectDatabase();
  await Book.deleteMany({});
  await Author.deleteMany({});
  await User.deleteMany({});
  const users = [];
  for (const email of ['reader1@example.com', 'reader2@example.com']) {
    users.push(await User.create({ email, passwordHash: await bcrypt.hash(password, 12), role: 'user' }));
  }
  await createAdmin(adminEmail, password);
  const authors = await Author.create([
    { name: 'Ursula K. Le Guin', born: 1929 },
    { name: 'Aldous Huxley', born: 1894 },
    { name: 'Stephen Hawking', born: 1942 },
    { name: 'Yuval Noah Harari', born: 1976 }
  ]);
  const books = [
    { title: 'A Wizard of Earthsea', author: authors[0]._id, year: 1968, genre: 'fantasy', read: true, rating: 5, tags: ['Classic', 'magic'] },
    { title: 'The Left Hand of Darkness', author: authors[0]._id, year: 1969, genre: 'fiction', read: true, rating: 4, tags: ['science fiction'] },
    { title: 'The Dispossessed', author: authors[0]._id, year: 1974, genre: 'fiction', tags: ['political'] },
    { title: 'Brave New World', author: authors[1]._id, year: 1932, genre: 'fiction', read: true, rating: 4, tags: ['dystopia'] },
    { title: 'Island', author: authors[1]._id, year: 1962, genre: 'fiction' },
    { title: 'A Brief History of Time', author: authors[2]._id, year: 1988, genre: 'science', read: true, rating: 5, tags: ['cosmos', 'science'] },
    { title: 'The Grand Design', author: authors[2]._id, year: 2010, genre: 'science' },
    { title: 'Sapiens', author: authors[3]._id, year: 2011, genre: 'history', read: true, rating: 3, tags: ['humanity'] }
  ];
  await Book.create(books.map((book, index) => ({ ...book, owner: users[index < 5 ? 0 : 1]._id })));
  console.log('Seed complete: 2 users, 1 administrator, 4 authors, 8 books.');
} catch (error) {
  console.error('Seed failed:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
