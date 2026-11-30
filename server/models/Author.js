import mongoose from 'mongoose';
import { toJSON } from './toJSON.js';

const authorSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 100, unique: true },
  born: {
    type: Number, min: 1000, max: () => new Date().getFullYear(),
    validate: { validator: (value) => value == null || Number.isInteger(value), message: 'born must be an integer' }
  }
}, { strict: true, timestamps: true, toJSON: { transform: toJSON } });

export default mongoose.model('Author', authorSchema);
