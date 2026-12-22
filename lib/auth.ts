import { googleConfig } from "./google.ts";
import { betterAuth } from "better-auth";
import { Pool } from "pg";
const globalDb = globalThis as typeof globalThis & { nitPool?: Pool };
export const db = (globalDb.nitPool ??= new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 4,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 10000,
}));
const google = googleConfig(process.env);
export const options = {
  baseURL: process.env.BETTER_AUTH_URL,
  socialProviders: google ? { google } : {},
  account: { accountLinking: { enabled: false } },
  database: db,
  emailAndPassword: { enabled: true, minPasswordLength: 10 },
  rateLimit: { enabled: true as const, storage: "database" as const },
};
export const auth = betterAuth(options);
