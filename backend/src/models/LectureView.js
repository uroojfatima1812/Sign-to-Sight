import mongoose from 'mongoose';

// Remembers when a person last opened a lecture: drives the "New" badge and "Continue reading".
const lectureViewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    lecture: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture', required: true },
    lastOpenedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);
lectureViewSchema.index({ user: 1, lecture: 1 }, { unique: true });
lectureViewSchema.index({ user: 1, lastOpenedAt: -1 });
export default mongoose.model('LectureView', lectureViewSchema);
