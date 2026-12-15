import mongoose from 'mongoose';

const enrollmentSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);
enrollmentSchema.index({ course: 1, user: 1 }, { unique: true });
enrollmentSchema.index({ user: 1, createdAt: -1 });
export default mongoose.model('Enrollment', enrollmentSchema);
