import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB() {
  mongoose.set('strictQuery', true);
  try {
    const conn = await mongoose.connect(env.mongodbUri, {
      autoIndex: true,
      serverSelectionTimeoutMS: 10000,
      family: 4,
    });
    console.log(`[DB] Connected to MongoDB: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    console.error('[DB] MongoDB connection failed:', err.message);
    if (err.message?.includes('SSL alert number 80') || err.message?.includes('whitelist') || err.message?.includes('Could not connect')) {
      console.error('[DB] Tip: Your current public IP is likely not allowed in MongoDB Atlas -> Network Access -> Add IP Address (or Allow Access From Anywhere: 0.0.0.0/0 for dynamic Wi-Fi / Render).');
    }
    throw err;
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
