import mongoose from 'mongoose';

const lectureSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    subject: { type: String, trim: true, maxlength: 80, default: '' },
    language: { type: String, default: 'en-US', maxlength: 10 },
    // Sharing chain: admin -> teachers (sharedWithTeachers) -> students (isShared)
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', default: null }, // null = visible to every student when shared
    isShared: { type: Boolean, default: false },
    sharedWithTeachers: { type: Boolean, default: false },
    captionCount: { type: Number, default: 0 },
    wordCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);
// Indexes that match the filters + sorts used by the paginated list endpoints
lectureSchema.index({ user: 1, createdAt: -1 });
lectureSchema.index({ isShared: 1, createdAt: -1 });
lectureSchema.index({ sharedWithTeachers: 1, createdAt: -1 });
lectureSchema.index({ course: 1, isShared: 1 });
lectureSchema.index({ createdAt: -1 });
export default mongoose.model('Lecture', lectureSchema);
