import mongoose from 'mongoose';
import Book from './models/Book.js';
import Author from './models/Author.js';

export async function connectDatabase() {
  mongoose.set('debug', process.env.MONGOOSE_DEBUG === 'true');
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist', {
    serverSelectionTimeoutMS: 3000
  });
  await Promise.all([Author.init(), Book.init()]);
}
