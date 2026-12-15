import mongoose from 'mongoose';

// In-app notification. Only a type and a few values are stored; the app builds the sentence in the reader's language.
const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, required: true, enum: ['lecture_shared', 'lecture_shared_teachers', 'question_asked', 'question_answered', 'class_joined'] },
    data: { type: Map, of: String, default: {} },
    lecture: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture', default: null },
    question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', default: null },
    read: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 90 }, // removed automatically after 90 days
  },
  { versionKey: false }
);
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, read: 1 });
export default mongoose.model('Notification', notificationSchema);
