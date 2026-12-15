import mongoose from 'mongoose';

// A class a teacher runs. Students join with the code; lectures can be published to one class only.
const courseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    subject: { type: String, trim: true, maxlength: 80, default: '' },
    joinCode: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 12 },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);
courseSchema.index({ owner: 1, createdAt: -1 });
export default mongoose.model('Course', courseSchema);
