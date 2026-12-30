import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { afterAll, afterEach, beforeAll, inject } from "vitest";
import { connectDb } from "@/lib/db";

/** Gives a test file its own empty database, cleared after every test. */
export function setUpTestDb() {
  beforeAll(async () => {
    process.env.MONGODB_URI = `${inject("mongoUri")}test-${randomUUID()}`;
    process.env.APP_URL = "http://localhost:3000";
    process.env.BETTER_AUTH_SECRET = "test-secret-that-is-at-least-32-characters";
    process.env.EMAIL_FROM = "test@example.com";
    await connectDb();
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  });
  afterEach(async () => {
    await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})));
  });
  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
}
