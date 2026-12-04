import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { afterAll, beforeAll } from 'vitest';

let database;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = randomBytes(48).toString('hex');
process.env.MONGODB_URI = 'mongodb://127.0.0.1/isolated-placeholder';
process.env.CLIENT_ORIGINS = 'http://localhost:5173';
beforeAll(async () => {
  database = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  await mongoose.connect(database.getUri('spendwise_test'));
  const { initializeModels } = await import('../src/models/index.js');
  await initializeModels();
}, 180_000);
afterAll(async () => {
  await mongoose.disconnect();
  await database?.stop();
}, 30_000);
