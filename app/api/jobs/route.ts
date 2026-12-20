import { db } from "../../../lib/auth";
import { member, fail, reply, localWrite } from "../../../lib/member";
import { posting } from "../../../modules/jobs/input";
import { indiaDay } from "../../../modules/jobs/dates";
import { z } from "zod";
export async function GET(req: Request) {
  const user = await member(req);
  if (!user) return fail("Sign in with an approved campus profile.", 403);
  const p = new URL(req.url).searchParams;
  const offset = Math.min(
    100000,
    Math.max(0, parseInt(p.get("offset") || "0") || 0),
  );
  const result = await db.query(
    `SELECT j.*,EXISTS(SELECT 1 FROM referrals WHERE sender=$1 AND recipient=j.owner AND status='pending') AS pending,j.deadline::text AS day,(j.closed OR j.deadline<$2::date) AS inactive,p.name,p.campus,p.accepting,j.owner=$1 AS mine,s.job IS NOT NULL AS saved,coalesce(s.applied,false) AS applied
 FROM jobs j JOIN profiles p ON p.id=j.owner LEFT JOIN job_saves s ON s.job=j.id AND s.member=$1
 WHERE p.verified AND CASE WHEN $7='mine' THEN j.owner=$1 WHEN $7='saved' THEN s.job IS NOT NULL AND p.listed WHEN $7='applied' THEN s.applied AND p.listed ELSE p.listed AND NOT j.closed AND j.deadline >= $2::date END
 AND NOT EXISTS(SELECT 1 FROM hidden_pairs WHERE viewer=$1 AND hidden=j.owner)
 AND strpos(lower(j.company||' '||j.title||' '||j.location),lower($4))>0
 AND ($5='' OR j.kind=$5) AND ($6='' OR j.mode=$6)
 AND (NOT $8 OR (NOT j.closed AND j.deadline BETWEEN $2::date AND ($2::date+6))) ORDER BY CASE WHEN $8 THEN j.deadline END,j.created DESC,j.id LIMIT 13 OFFSET $3`,
    [
      user.id,
      indiaDay(),
      offset,
      ...["q", "kind", "mode"].map((k) =>
        (p.get(k) || "").trim().slice(0, 100),
      ),
      p.get("view") || "",
      p.get("soon") === "true",
    ],
  );
  return reply({
    alumni: user.kind === "alumni",
    canPost: user.kind === "alumni" && user.listed,
    jobs: result.rows.slice(0, 12),
    more: result.rows.length > 12,
  });
}
export async function POST(req: Request) {
  if (!localWrite(req)) return fail("Invalid origin", 403);
  const user = await member(req);
  if (!user) return fail("Approval required", 403);
  const body = await req.json().catch(() => null);
  if (body?.action === "publish") {
    if (!user.listed || user.kind !== "alumni")
      return fail("Only listed alumni can post", 403);
    const input = posting.safeParse(body);
    if (!input.success)
      return fail(
        "Check " +
          String(input.error.issues[0].path[0] ?? "posting details") +
          " and try again.",
      );
    const b = input.data;
    const result = await db.query(
      `INSERT INTO jobs(owner,title,company,location,kind,mode,url,description,deadline) SELECT id,$2,$3,$4,$5,$6,$7,$8,$9 FROM profiles WHERE id=$1 AND verified AND listed AND kind='alumni' ON CONFLICT DO NOTHING RETURNING id`,
      [
        user.id,
        b.title,
        b.company,
        b.location,
        b.kind,
        b.mode,
        b.url,
        b.description,
        b.deadline,
      ],
    );
    return result.rowCount
      ? reply(result.rows[0], 201)
      : fail("Close the previous posting with this link first.", 409);
  }
  const id = z.string().uuid().safeParse(body?.id);
  if (!id.success) return fail("Select a posting");
  if (body.action === "close") {
    const result = await db.query(
      "UPDATE jobs SET closed=true WHERE id=$1 AND owner=$2 AND NOT closed",
      [id.data, user.id],
    );
    return result.rowCount
      ? reply({ ok: true })
      : fail("Posting unavailable", 404);
  }
  if (body.action === "remove") {
    await db.query("DELETE FROM job_saves WHERE job=$1 AND member=$2", [
      id.data,
      user.id,
    ]);
    return reply({ ok: true });
  }
  if (body.action === "track" && typeof body.applied === "boolean") {
    const result = await db.query(
      `INSERT INTO job_saves(member,job,applied)
 SELECT $1,j.id,$3 FROM jobs j JOIN profiles p ON p.id=j.owner
 WHERE j.id=$2 AND p.listed AND p.verified AND j.owner<>$1
 AND NOT EXISTS(SELECT 1 FROM hidden_pairs WHERE viewer=$1 AND hidden=j.owner)
 AND ((NOT j.closed AND j.deadline >= $4::date) OR EXISTS(SELECT 1 FROM job_saves WHERE member=$1 AND job=j.id))
 ON CONFLICT(member,job) DO UPDATE SET applied=excluded.applied`,
      [user.id, id.data, body.applied, indiaDay()],
    );
    return result.rowCount
      ? reply({ ok: true })
      : fail("Posting unavailable", 404);
  }
  return fail("Unknown action");
}
