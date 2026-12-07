import { randomBytes } from 'node:crypto';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { afterAll, beforeAll } from 'vitest';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';

let database;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = randomBytes(48).toString('hex');
process.env.MONGODB_URI = 'mongodb://127.0.0.1/isolated-placeholder';
process.env.CLIENT_ORIGINS = 'http://localhost:5173';
beforeAll(async () => {
  database = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  await connectDatabase(database.getUri('spendwise_test'));
}, 180_000);
afterAll(async () => {
  await disconnectDatabase();
  await database?.stop();
}, 30_000);
