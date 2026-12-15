import mongoose from 'mongoose';

// One entry in the sign dictionary: a word/phrase -> an image. "aliases" show the same sign (hi, hey -> hello).
// Single-letter entries in category "Alphabet" are used for fingerspelling.
const signSchema = new mongoose.Schema(
  {
    word: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 40 },
    aliases: { type: [String], default: [] },
    category: { type: String, trim: true, maxlength: 40, default: 'General', index: true },
    image: { type: String, required: true }, // validated data URL; served as a real file by GET /api/signs/:id/image
    isPlaceholder: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);
signSchema.index({ aliases: 1 });
export default mongoose.model('Sign', signSchema);
