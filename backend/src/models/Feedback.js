import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    subject: { type: String, required: true, trim: true, maxlength: 100 },
    message: { type: String, required: true, trim: true, maxlength: 1500 },
    rating: { type: Number, min: 1, max: 5, default: 5 },
    status: { type: String, enum: ['open', 'reviewed', 'resolved'], default: 'open' },
    adminReply: { type: String, default: '', maxlength: 1500 },
  },
  { timestamps: true }
);
feedbackSchema.index({ status: 1, createdAt: -1 });
export default mongoose.model('Feedback', feedbackSchema);
