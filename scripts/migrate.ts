import { readFileSync } from "node:fs";
import { getMigrations } from "better-auth/db/migration";
import { db, options } from "../lib/auth.ts";
if (!process.env.DATABASE_URL) throw Error("Set DATABASE_URL");
try {
  const migration = await getMigrations(options);
  await migration.runMigrations();
  await db.query(
    readFileSync(
      new URL("../db/migrations/001_network.sql", import.meta.url),
      "utf8",
    ),
  );
  console.log("Network schema ready");
} finally {
  await db.end();
}
