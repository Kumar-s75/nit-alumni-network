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
    `SELECT j.*,j.deadline::text AS day,p.name,p.campus,p.accepting,j.owner=$1 AS mine,s.job IS NOT NULL AS saved,coalesce(s.applied,false) AS applied
 FROM jobs j JOIN profiles p ON p.id=j.owner LEFT JOIN job_saves s ON s.job=j.id AND s.member=$1
 WHERE p.verified AND p.listed AND NOT j.closed AND j.deadline >= $2::date
 AND NOT EXISTS(SELECT 1 FROM hidden_pairs WHERE viewer=$1 AND hidden=j.owner)
 ORDER BY j.created DESC,j.id LIMIT 13 OFFSET $3`,
    [user.id, indiaDay(), offset],
  );
  return reply({
    canPost: user.kind === "alumni" && user.listed,
    jobs: result.rows.slice(0, 12),
    more: result.rows.length > 12,
  });
}
