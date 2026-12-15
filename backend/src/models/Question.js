import mongoose from 'mongoose';

// A student's question about a lecture (optionally about one caption). The lecture's teacher answers it.
const questionSchema = new mongoose.Schema(
  {
    lecture: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture', required: true },
    caption: { type: mongoose.Schema.Types.ObjectId, ref: 'Caption', default: null },
    captionText: { type: String, default: '', maxlength: 2000 },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, trim: true, maxlength: 500 },
    answer: { type: String, default: '', trim: true, maxlength: 1000 },
    answeredAt: { type: Date, default: null },
  },
  { timestamps: true }
);
questionSchema.index({ teacher: 1, createdAt: -1 });
questionSchema.index({ student: 1, createdAt: -1 });
questionSchema.index({ lecture: 1 });
export default mongoose.model('Question', questionSchema);
