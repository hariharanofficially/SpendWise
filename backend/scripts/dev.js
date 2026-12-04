import { mkdir, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import dotenv from 'dotenv';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

dotenv.config({ quiet: true });
if (process.env.MONGODB_URI) {
  await import('../src/server.js');
} else {
  const folder = resolve('../.local');
  const data = resolve(folder, 'mongo');
  const info = resolve(folder, 'mongo-uri');
  const mongoPort = Number(process.env.LOCAL_MONGODB_PORT || 27017);
  if (!Number.isInteger(mongoPort) || mongoPort < 1024 || mongoPort > 65535) {
    throw new Error('Set LOCAL_MONGODB_PORT to a port number from 1024 through 65535.');
  }
  // Check the configured port before opening the persistent database files.
  const probe = createServer();
  await new Promise((resolve, reject) => {
    probe.once('error', (cause) =>
      reject(new Error('Local MongoDB cannot bind to port ' + mongoPort + '.', { cause })),
    );
    probe.listen(mongoPort, '127.0.0.1', () => probe.close(resolve));
  });
  await mkdir(data, { recursive: true });
  const database = await MongoMemoryReplSet.create({
    instanceOpts: [{ dbPath: data, port: mongoPort }],
    replSet: { count: 1, name: 'spendwise-local', storageEngine: 'wiredTiger', ip: '127.0.0.1' },
  });
  const uri = database.getUri('spendwise');
  if (Number(new URL(uri).port) !== mongoPort) {
    await database.stop({ doCleanup: false, force: false });
    throw new Error('MongoDB could not use LOCAL_MONGODB_PORT. Free that port and try again.');
  }
  await writeFile(info, uri, { mode: 0o600 });
  console.log('Local MongoDB is listening at ' + uri);
  const server = spawn(process.execPath, ['--watch', 'src/server.js'], {
    env: { ...process.env, MONGODB_URI: uri },
    stdio: 'inherit',
  });
  let stopping = false;
  async function stop(code = 0) {
    if (stopping) return;
    stopping = true;
    server.kill();
    await database.stop({ doCleanup: false, force: false });
    await rm(info, { force: true });
    process.exitCode = code;
  }
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => void stop());
  server.once('exit', (code) => void stop(code ?? 0));
}
