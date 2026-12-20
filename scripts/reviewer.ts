import { db } from "../lib/auth.ts";
const [action, id] = process.argv.slice(2);
if (!process.env.DATABASE_URL || !id || !["grant", "remove"].includes(action))
  throw Error("Use grant or remove and an independently confirmed account ID");
try {
  const result = await db.query(
    action === "grant"
      ? "INSERT INTO reviewers(id) SELECT id FROM profiles WHERE verified AND id=$1 ON CONFLICT DO NOTHING"
      : "DELETE FROM reviewers WHERE id=$1",
    [id],
  );
  if (!result.rowCount)
    throw Error("No change. Check approval and account ID.");
  console.log("Reviewer assignment updated");
} finally {
  await db.end();
}
