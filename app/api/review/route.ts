import { auth, db } from "../../../lib/auth";
import { z } from "zod";
function respond(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
async function reviewer(req: Request) {
  const id = (await auth.api.getSession({ headers: req.headers }))?.user.id;
  if (!id) return null;
  return (
    await db.query(
      "SELECT id FROM reviewers JOIN profiles USING(id) WHERE verified AND id=$1",
      [id],
    )
  ).rowCount
    ? id
    : null;
}
export async function GET(req: Request) {
  const id = await reviewer(req);
  if (!id) return respond({ error: "Reviewer access required" }, 403);
  const params = new URL(req.url).searchParams;
  const rows = await db.query(
    `SELECT p.id,p.name,p.campus,p.kind,p.verified,u.email,p.xmin::text AS version FROM profiles p JOIN "user" u ON u.id=p.id WHERE p.id<>$1 AND p.verified=$2 AND strpos(lower(p.name||' '||u.email||' '||p.campus),lower($3))>0 ORDER BY p.name,p.id LIMIT 26 OFFSET $4`,
    [
      id,
      params.get("list") === "approved",
      (params.get("q") || "").slice(0, 100),
      Math.min(100000, Math.max(0, parseInt(params.get("offset") || "0") || 0)),
    ],
  );
  const history = await db.query(
    "SELECT reviews.id,p.name,approved,created,coalesce(staff.name,'Operator') AS staff FROM reviews JOIN profiles p ON p.id=member LEFT JOIN profiles staff ON staff.id=reviewer ORDER BY created DESC LIMIT 20",
  );
  return respond({
    history: history.rows,
    members: rows.rows.slice(0, 25),
    more: rows.rows.length > 25,
  });
}
export async function POST(req: Request) {
  if (
    !process.env.BETTER_AUTH_URL ||
    req.headers.get("origin") !== new URL(process.env.BETTER_AUTH_URL).origin ||
    req.headers.get("content-type") !== "application/json"
  )
    return respond({ error: "Invalid origin" }, 403);
  const id = await reviewer(req);
  const parsed = z
    .object({
      member: z.string().max(100),
      version: z.string().max(20),
      approved: z.boolean(),
    })
    .safeParse(await req.json().catch(() => null));
  if (!id || !parsed.success || parsed.data.member === id)
    return respond({ error: "Review unavailable" }, 403);
  const { approved, member, version } = parsed.data;
  const result = await db.query(
    `WITH changed AS (UPDATE profiles SET verified=$1 WHERE id=$2 AND xmin::text=$3 AND verified<>$1 AND EXISTS(SELECT 1 FROM reviewers JOIN profiles USING(id) WHERE id=$4 AND verified) RETURNING id)
 INSERT INTO reviews(reviewer,member,approved) SELECT $4,id,$1 FROM changed`,
    [approved, member, version, id],
  );
  return result.rowCount
    ? respond({ ok: true })
    : respond({ error: "Record changed. Refresh the queue." }, 409);
}
