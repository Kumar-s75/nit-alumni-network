import { readFileSync } from "node:fs";
import { roster, lookup } from "../modules/directory/roster.ts";
import { db } from "../lib/auth.ts";
const mode = process.argv[2] || "check";
if (!["check", "apply", "withdraw"].includes(mode) || !process.env.DATABASE_URL)
  throw Error("Check mode and database configuration");
const raw = readFileSync(0, "utf8");
try {
  if (mode === "withdraw") {
    await db.query("DELETE FROM roster_drafts WHERE lookup=$1", [lookup(raw)]);
    console.log("Draft withdrawal processed");
  } else {
    let value: unknown;
    try {
      value = JSON.parse(raw);
    } catch {
      throw Error("Expected a JSON array");
    }
    const parsed = roster.safeParse(value);
    if (!parsed.success)
      throw Error(
        "Check fields, campus, consent and duplicate emails near " +
          parsed.error.issues[0].path.join("."),
      );
    const rows = parsed.data.map(({ email, ...row }) => ({
      ...row,
      lookup: lookup(email),
    }));
    if (mode === "apply") {
      await db.query(
        `INSERT INTO roster_drafts(lookup,name,campus,branch,graduation,consent_ref)
 SELECT lookup,name,campus,branch,graduation,"consentRef" FROM jsonb_to_recordset($1::jsonb) AS r(lookup text,name text,campus text,branch text,graduation int,"consentRef" text)
 ON CONFLICT(lookup) DO UPDATE SET name=excluded.name,campus=excluded.campus,branch=excluded.branch,graduation=excluded.graduation,consent_ref=excluded.consent_ref,imported=now()`,
        [JSON.stringify(rows)],
      );
    }
    console.log(mode, rows.length, "drafts. No profiles published.");
  }
} finally {
  await db.end();
}
