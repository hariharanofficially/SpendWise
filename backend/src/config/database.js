import mongoose from 'mongoose';
import { initializeModels } from '../models/index.js';

export async function connectDatabase(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  await initializeModels();
}

export function disconnectDatabase() {
  return mongoose.disconnect();
}

export async function databaseReady() {
  if (mongoose.connection.readyState !== 1) return false;
  try {
    await mongoose.connection.db.command({ ping: 1 }, { timeoutMS: 1200 });
    return true;
  } catch {
    return false;
  }
}
