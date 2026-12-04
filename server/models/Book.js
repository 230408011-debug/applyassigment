import mongoose from 'mongoose';
import { toJSON } from './toJSON.js';

export const genres = ['fiction', 'non-fiction', 'science', 'history', 'fantasy', 'other'];
const bookSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'Author', required: true },
  year: {
    type: Number, required: true, min: 1000, max: new Date().getFullYear(),
    validate: { validator: Number.isInteger, message: 'year must be an integer' }
  },
  genre: { type: String, required: true, enum: genres, default: 'other' },
  read: { type: Boolean, required: true, default: false },
  rating: {
    type: Number, min: 1, max: 5, default: null,
    validate: {
      validator(value) { return value === null || (Number.isInteger(value) && this.read === true); },
      message: 'rating must be an integer from 1 to 5 and is allowed only for a read book'
    }
  },
  tags: {
    type: [{ type: String, trim: true, lowercase: true, minlength: 1, maxlength: 20 }],
    default: [], castNonArrays: false,
    validate: { validator: (tags) => Array.isArray(tags) && tags.length <= 5, message: 'tags must be an array with at most 5 tags' }
  },
  titleKey: { type: String, select: false }
}, { strict: true, timestamps: true, toJSON: { transform: toJSON } });

bookSchema.pre('validate', function () {
  if (typeof this.title === 'string') this.titleKey = this.title.trim().toLowerCase();
  // The rating constraint depends on read, including a PATCH that changes only read.
  if (this.isModified('read')) this.markModified('rating');
});
bookSchema.index({ owner: 1, titleKey: 1, author: 1 }, { unique: true });

export default mongoose.model('Book', bookSchema);
