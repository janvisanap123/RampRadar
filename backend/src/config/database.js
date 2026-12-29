import mongoose from 'mongoose';

/**
 * Connects to MongoDB using Mongoose and ensures errors are handled cleanly.
 */
export async function connectDatabase(mongoUri) {
  if (!mongoUri) {
    throw new Error(
      'MONGODB_URI is not configured. Add your MongoDB Atlas or local connection string to backend/.env.',
    );
  }

  mongoose.set('strictQuery', true);
  // Note: Untrusted client inputs are sanitized by `sanitizeRequest` middleware (strips $/./__proto__).
  // Do NOT enable global `sanitizeFilter: true`, because Mongoose wraps server-authored `$in`/`$or`/`$nin`/`$lt` operators.

  await mongoose.connect(mongoUri, {
    dbName: process.env.MONGODB_DB_NAME || 'rampradar',
    autoIndex: true,
    serverSelectionTimeoutMS: 10000,
  });

  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDatabaseStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
}
