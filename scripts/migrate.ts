import { readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { getMigrations } from "better-auth/db/migration";
import { db, options } from "../lib/auth.ts";
if (!process.env.DATABASE_URL) throw Error("Set DATABASE_URL");
const dir = new URL("../db/migrations/", import.meta.url);
const client = await db.connect();
try {
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(3104181)");
  await (await getMigrations(options)).runMigrations();
  await client.query(
    "CREATE TABLE IF NOT EXISTS network_versions(filename text primary key, checksum text not null, applied timestamptz default now())",
  );
  for (const name of readdirSync(dir)
    .filter((n) => n.endsWith(".sql"))
    .sort()) {
    const sql = readFileSync(new URL(name, dir), "utf8");
    const sum = createHash("sha256").update(sql).digest("hex");
    const old = (
      await client.query(
        "SELECT checksum FROM network_versions WHERE filename=$1",
        [name],
      )
    ).rows[0];
    if (old && old.checksum !== sum) throw Error("Modified migration " + name);
    if (!old) {
      await client.query(sql);
      await client.query(
        "INSERT INTO network_versions(filename,checksum) VALUES($1,$2)",
        [name, sum],
      );
      console.log("Applied", name);
    }
  }
  await client.query("COMMIT");
} catch (e) {
  await client.query("ROLLBACK");
  throw e;
} finally {
  client.release();
  await db.end();
}
