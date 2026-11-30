import mongoose from 'mongoose';
import { connectDatabase } from './db.js';
import Author from './models/Author.js';
import Book from './models/Book.js';

try {
  await connectDatabase();
  await Book.deleteMany({});
  await Author.deleteMany({});
  const authors = await Author.create([
    { name: 'Ursula K. Le Guin', born: 1929 },
    { name: 'Aldous Huxley', born: 1894 },
    { name: 'Stephen Hawking', born: 1942 },
    { name: 'Yuval Noah Harari', born: 1976 }
  ]);
  await Book.create([
    { title: 'A Wizard of Earthsea', author: authors[0]._id, year: 1968, genre: 'fantasy', read: true, rating: 5, tags: ['Classic', 'magic'] },
    { title: 'The Left Hand of Darkness', author: authors[0]._id, year: 1969, genre: 'fiction', read: true, rating: 4, tags: ['science fiction'] },
    { title: 'The Dispossessed', author: authors[0]._id, year: 1974, genre: 'fiction', tags: ['political'] },
    { title: 'Brave New World', author: authors[1]._id, year: 1932, genre: 'fiction', read: true, rating: 4, tags: ['dystopia'] },
    { title: 'Island', author: authors[1]._id, year: 1962, genre: 'fiction' },
    { title: 'A Brief History of Time', author: authors[2]._id, year: 1988, genre: 'science', read: true, rating: 5, tags: ['cosmos', 'science'] },
    { title: 'The Grand Design', author: authors[2]._id, year: 2010, genre: 'science' },
    { title: 'Sapiens', author: authors[3]._id, year: 2011, genre: 'history', read: true, rating: 3, tags: ['humanity'] }
  ]);
  console.log('Seed complete: 4 authors, 8 books.');
} catch (error) {
  console.error('Seed failed:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
