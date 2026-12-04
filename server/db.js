import mongoose from 'mongoose';
import Book from './models/Book.js';
import Author from './models/Author.js';
import User from './models/User.js';

export async function connectDatabase() {
  mongoose.set('debug', false); // Database debug output could expose password hashes.
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist', {
    serverSelectionTimeoutMS: 3000
  });
  await Promise.all([Author.init(), User.init()]);
  // Removes the old global title/author index and builds per-owner uniqueness.
  await Book.syncIndexes();
}
