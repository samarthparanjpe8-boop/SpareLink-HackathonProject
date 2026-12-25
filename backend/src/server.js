const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const app = require('./app');
const {
  startSpareBucksWorker,
  stopSpareBucksWorker,
} = require('./sparebucks/services/sparebucksJob.service');

let server;

async function startServer() {
  try {
    await connectDB();

    server = app.listen(env.PORT, () => {
      console.log(`[Server] SpareLink backend running on port ${env.PORT} (${env.NODE_ENV})`);
      startSpareBucksWorker();
    });
  } catch (error) {
    console.error('[Server] Startup failed:', error.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`[Server] Received ${signal}. Shutting down gracefully...`);
  stopSpareBucksWorker();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
