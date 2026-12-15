import mongoose from 'mongoose';

// Words that were spoken but had no sign. Admins use this list to decide what to add next.
const missingSchema = new mongoose.Schema({
  word: { type: String, required: true, unique: true, lowercase: true },
  count: { type: Number, default: 0 },
  lastSeen: { type: Date, default: Date.now },
});
missingSchema.index({ count: -1, lastSeen: -1 });
export default mongoose.model('MissingWord', missingSchema);
