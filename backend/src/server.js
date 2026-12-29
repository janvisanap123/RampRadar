import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { assertProductionSecrets, env } from './config/env.js';
import { logger } from './utils/safeLogger.js';

async function startServer() {
  assertProductionSecrets();

  try {
    await connectDatabase(env.mongoUri);
    logger.info('Connected to MongoDB database.');
  } catch (err) {
    logger.error('MongoDB connection failed. Server cannot start safely.', {
      error: err.message,
    });
    process.exit(1);
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    logger.info(`RampRadar backend listening on port ${env.port} (${env.nodeEnv}).`, {
      gemmaModel: env.gemmaModelId,
      gemmaKeyConfigured: Boolean(env.gemmaApiKey),
    });
  });

  const shutdown = async () => {
    logger.info('Shutting down RampRadar backend...');
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer();
