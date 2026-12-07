import { createServer } from 'node:http';
import { config } from './config/environment.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { app } from './app.js';

const server = createServer(app);
let stopping = false;

async function stop() {
  if (stopping) return;
  stopping = true;
  const deadline = setTimeout(() => server.closeAllConnections(), 10_000);
  deadline.unref();
  try {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  } finally {
    clearTimeout(deadline);
    await disconnectDatabase();
  }
}

try {
  await connectDatabase(config.MONGODB_URI);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(config.PORT, config.HOST, () => {
      server.off('error', reject);
      resolve();
    });
  });
  console.log('SpendWise API listening on ' + config.HOST + ':' + config.PORT);
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      stop().catch((error) => {
        console.error('SpendWise shutdown failed.', error.name);
        process.exitCode = 1;
      });
    });
  }
} catch (error) {
  console.error(
    'SpendWise could not start. Check the API bind address and port, or the database connection and permissions.',
    error.code ?? error.name,
  );
  process.exitCode = 1;
  await disconnectDatabase();
}
