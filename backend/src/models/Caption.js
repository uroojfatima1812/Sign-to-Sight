import mongoose from 'mongoose';

const captionSchema = new mongoose.Schema({
  lecture: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture', required: true },
  recognizedText: { type: String, required: true, maxlength: 2000 },
  translation: { type: String, default: '', maxlength: 4000 },
  timestamp: { type: Date, default: Date.now },
});
captionSchema.index({ lecture: 1, timestamp: 1 });
export default mongoose.model('Caption', captionSchema);
