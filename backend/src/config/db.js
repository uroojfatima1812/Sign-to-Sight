import mongoose from 'mongoose';
import { env } from './env.js';

mongoose.set('strictQuery', true);
export async function connectDB(uri = env.mongoUri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  return mongoose.connection;
}
export const disconnectDB = () => mongoose.disconnect();
export const dbState = () => ['disconnected', 'connected', 'connecting', 'disconnecting'][mongoose.connection.readyState] || 'unknown';
