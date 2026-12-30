import mongoose from "mongoose";
import { getEnv } from "./env";

// Next.js reloads modules in development. Keeping the promise on globalThis
// stops every reload from opening another connection pool.
const store = globalThis as typeof globalThis & { mongoosePromise?: Promise<typeof mongoose> };

export function connectDb() {
  store.mongoosePromise ??= mongoose
    .connect(getEnv().MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
    .catch((error) => {
      store.mongoosePromise = undefined; // allow the next request to try again
      throw error;
    });
  return store.mongoosePromise;
}
