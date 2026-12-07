import mongoose from 'mongoose';
import { config } from './config/environment.js';
import { initializeModels } from './models/index.js';
import { app } from './app.js';

try {
  await mongoose.connect(config.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await initializeModels();
  const server = app.listen(config.PORT, config.HOST, () =>
    console.log('SpendWise API listening on ' + config.HOST + ':' + config.PORT),
  );
  for (const signal of ['SIGINT', 'SIGTERM'])
    process.once(signal, () =>
      server.close(async () => {
        await mongoose.disconnect();
        process.exit(0);
      }),
    );
} catch (error) {
  console.error(
    'SpendWise could not initialize MongoDB. Check MONGODB_URI, replica set, connectivity and database permissions.',
    error.name,
  );
  await mongoose.disconnect();
  process.exitCode = 1;
}
