import { db } from "../lib/auth.ts";
const [decision, email, campus, kind] = process.argv.slice(2);
if (
  !process.env.DATABASE_URL ||
  !["approve", "revoke"].includes(decision) ||
  !email ||
  !campus ||
  !kind
)
  throw Error(
    'Usage: npm run review -- approve|revoke email "Campus" alumni|student',
  );
try {
  const result = await db.query(
    'WITH changed AS (UPDATE profiles p SET verified=$1 FROM "user" u WHERE u.id=p.id AND u.email=$2 AND campus=$3 AND kind=$4 AND verified<>$1 RETURNING p.id) INSERT INTO reviews(member,approved) SELECT id,$1 FROM changed',
    [decision === "approve", email.toLowerCase(), campus, kind],
  );
  if (result.rowCount !== 1)
    throw Error("No matching profile or status already set");
  console.log("Review recorded.");
} finally {
  await db.end();
}
