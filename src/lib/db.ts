import mongoose from "mongoose";

const MONGO_URI = process.env.MONGO_URI!;

interface CachedConnection {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

const cached: CachedConnection = (global as Record<string, unknown>).__mongoose as CachedConnection || { conn: null, promise: null };
(global as Record<string, unknown>).__mongoose = cached;

export async function dbConnect() {
  if (cached.conn) return cached.conn;
  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGO_URI).then((m) => m);
  }
  cached.conn = await cached.promise;
  return cached.conn;
}
