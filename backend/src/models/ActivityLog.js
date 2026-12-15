import mongoose from 'mongoose';

const logSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userName: { type: String, default: 'System' },
  action: { type: String, required: true },
  details: { type: String, default: '', maxlength: 500 },
  createdAt: { type: Date, default: Date.now, index: true },
});
export default mongoose.model('ActivityLog', logSchema);
