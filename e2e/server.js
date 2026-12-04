import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
const database = await MongoMemoryReplSet.create({
  replSet: { count: 1, storageEngine: 'wiredTiger' },
});
const frontendCommand = ['../node_modules/vite/bin/vite.js'];
if (process.env.SPENDWISE_E2E_DIST === '1') frontendCommand.push('preview');
frontendCommand.push('--port', '5174', '--strictPort');
const children = [
  spawn(process.execPath, ['src/server.js'], {
    cwd: resolve('backend'),
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_ENV: 'test',
      PORT: '5501',
      JWT_SECRET: randomBytes(48).toString('hex'),
      MONGODB_URI: database.getUri('spendwise_browser_test'),
      CLIENT_ORIGINS: 'http://localhost:5174',
      TRUST_PROXY_HOPS: '0',
    },
  }),
  spawn(process.execPath, frontendCommand, {
    cwd: resolve('frontend'),
    stdio: 'inherit',
    env: {
      ...process.env,
      VITE_API_URL: '/api/v1',
      VITE_API_PROXY_TARGET: 'http://127.0.0.1:5501',
    },
  }),
];
let stopping = false;
async function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
  await database.stop();
  process.exitCode = code;
}
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => void stop());
for (const child of children) child.once('exit', (code) => void stop(code ?? 1));
