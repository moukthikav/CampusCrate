import mongoose from 'mongoose';

/**
 * Connect Mongoose to MongoDB. Failing fast (short server selection timeout)
 * gives developers a clear error instead of a long silent hang.
 */
export async function connectDB(uri) {
  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000,
  });

  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
