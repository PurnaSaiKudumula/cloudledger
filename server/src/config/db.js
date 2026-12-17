import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config();

export async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Copy .env.example to server/.env first.');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
}

export function disconnectDB() {
  return mongoose.disconnect();
}
