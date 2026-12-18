import { createServer } from 'node:http';

import app from './app.js';
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';

async function start() {
  await connectDB(env.mongoUri);

  const server = createServer(app);
  let shuttingDown = false;

  server.listen(env.port, () => {
    console.log(`CampusCrate API listening on http://localhost:${env.port}`);
    console.log(`Environment: ${env.nodeEnv}`);
  });

  async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`\n${signal} received. Closing server and database connection...`);

    const forceExitTimer = setTimeout(() => {
      console.error('Shutdown took too long; forcing exit.');
      process.exit(1);
    }, 10_000);
    forceExitTimer.unref();

    server.close(async (error) => {
      try {
        await disconnectDB();
      } catch (disconnectError) {
        console.error('Error while disconnecting from MongoDB:', disconnectError.message);
      }

      if (error) {
        console.error('Error while closing the HTTP server:', error.message);
        process.exit(1);
      }

      console.log('Shutdown complete.');
      process.exit(0);
    });
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((error) => {
  console.error('Failed to start CampusCrate API:', error.message);
  console.error('Check that MongoDB is running and MONGODB_URI is correct.');
  process.exit(1);
});
