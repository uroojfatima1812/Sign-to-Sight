import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['student', 'teacher', 'admin'], default: 'student' },
    status: { type: String, enum: ['active', 'blocked'], default: 'active' },
    authProvider: { type: String, enum: ['password', 'google'], default: 'password' },
    googleId: { type: String, index: true, sparse: true },
    preferences: {
      fontSize: { type: Number, default: 30, min: 16, max: 72 },
      highContrast: { type: Boolean, default: true },
      language: { type: String, default: 'en-US', maxlength: 10 },
    },
    lastLogin: { type: Date },
    // Tokens carry this value; a password change alters it, which signs the user out everywhere else
    passwordChangedAt: { type: Date },
  },
  { timestamps: true }
);
userSchema.index({ createdAt: -1 });
userSchema.index({ role: 1, status: 1 });

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, env.bcryptRounds);
  if (!this.isNew) this.passwordChangedAt = new Date();
  next();
});
userSchema.methods.comparePassword = function comparePassword(plain) {
  return bcrypt.compare(String(plain), this.password);
};
// Defence in depth: even if a user document is serialised by mistake, secrets are removed
userSchema.set('toJSON', { transform: (_d, ret) => { delete ret.password; delete ret.googleId; delete ret.passwordChangedAt; delete ret.__v; return ret; } });

export default mongoose.model('User', userSchema);
