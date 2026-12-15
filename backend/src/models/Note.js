import mongoose from 'mongoose';

// A student's saved caption (bookmark) with an optional personal note. Private to its owner.
const noteSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    lecture: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture', required: true },
    caption: { type: mongoose.Schema.Types.ObjectId, ref: 'Caption', required: true },
    captionText: { type: String, required: true, maxlength: 2000 }, // copy, so the note still reads well if the caption changes
    text: { type: String, default: '', trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);
noteSchema.index({ user: 1, caption: 1 }, { unique: true }); // one note per caption per person
noteSchema.index({ user: 1, createdAt: -1 });
noteSchema.index({ user: 1, lecture: 1 });
export default mongoose.model('Note', noteSchema);
