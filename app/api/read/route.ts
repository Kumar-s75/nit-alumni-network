import { db } from "../../../lib/auth";
import { member, reply, fail, localWrite } from "../../../lib/member";
import { z } from "zod";
export async function POST(req: Request) {
  if (!localWrite(req)) return fail("Invalid origin", 403);
  const user = await member(req);
  if (!user) return fail("Campus approval required", 403);
  const parsed = z
    .array(
      z.object({
        id: z.string().uuid(),
        status: z.enum(["pending", "accepted", "declined", "withdrawn"]),
      }),
    )
    .min(1)
    .max(100)
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Invalid receipts");
  const result = await db.query(
    `INSERT INTO referral_reads(member,referral,status)
 SELECT DISTINCT $1,r.id,r.status FROM referrals r
 JOIN jsonb_to_recordset($2::jsonb) AS seen(id uuid,status text) ON seen.id=r.id AND seen.status=r.status
 JOIN profiles p ON p.id=CASE WHEN r.sender=$1 THEN r.recipient ELSE r.sender END
 WHERE (r.recipient=$1 OR r.sender=$1) AND p.verified
 AND NOT EXISTS(SELECT 1 FROM hidden_pairs WHERE viewer=$1 AND hidden=p.id)
 ON CONFLICT(member,referral) DO UPDATE SET status=excluded.status, seen=now()`,
    [user.id, JSON.stringify(parsed.data)],
  );
  return reply({ count: result.rowCount });
}
