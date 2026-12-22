import { lookup } from "../../../modules/directory/roster";
import { jobHost } from "../../../modules/referrals/job";
import { z } from "zod";
import { auth, db } from "../../../lib/auth";
import { campuses } from "../../../modules/directory/campuses";
import { socialUrl } from "../../../modules/profiles/social";
import { mayDecide } from "../../../modules/referrals/policy";
const json = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const error = (error: string, status = 400) => json({ error }, status);
const field = z.string().trim().min(1).max(90);
const action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("block"), target: field, enabled: z.boolean() }),
  z.object({ action: z.literal("bookmark"), target: field, save: z.boolean() }),
  z.object({
    action: z.literal("save"),
    name: field,
    branch: z.string().trim().max(90).default(""),
    graduation: z.preprocess(
      (v) => (v === "" || v == null ? null : v),
      z.coerce.number().int().min(1950).max(2100).nullable(),
    ),
    bio: z.string().trim().max(300).default(""),
    campus: field.refine((v) => campuses.includes(v)),
    kind: z.enum(["student", "alumni"]),
    role: field,
    company: field,
    linkedin: z
      .string()
      .max(180)
      .refine((v) => !v || socialUrl("linkedin", v)),
    github: z
      .string()
      .max(100)
      .refine((v) => !v || socialUrl("github", v)),
    listed: z.boolean(),
    accepting: z.boolean(),
  }),
  z.object({
    action: z.literal("request"),
    listing: z.string().uuid().optional(),
    recipient: field,
    job: z
      .string()
      .max(1024)
      .url()
      .refine((v) => !!jobHost(v)),
    note: z.string().trim().min(1).max(700),
  }),
  z.object({
    action: z.literal("decide"),
    id: z.string().uuid(),
    decision: z.enum(["accepted", "declined", "withdrawn"]),
  }),
]);
export async function GET(req: Request) {
  const user = (await auth.api.getSession({ headers: req.headers }))?.user;
  const id = user?.id;
  if (!id) return json({ signed: false });
  const me = (
    await db.query(
      "SELECT *,EXISTS(SELECT 1 FROM reviewers WHERE id=$1) AS reviewer FROM profiles WHERE id=$1",
      [id],
    )
  ).rows[0];
  if (!me && user?.emailVerified) {
    const draft = (
      await db.query(
        "SELECT name,campus,branch,graduation FROM roster_drafts WHERE lookup=$1 AND imported>now()-interval '90 days'",
        [lookup(user.email)],
      )
    ).rows[0];
    return json({ signed: true, draft });
  }
  if (!me?.verified) return json({ signed: true, me });
  const p = new URL(req.url).searchParams;
  const q = (p.get("q") || "").trim().slice(0, 100),
    campus = p.get("campus") || "";
  const offset = Math.min(
    100000,
    Math.max(0, parseInt(p.get("offset") || "0") || 0),
  );
  const [directory, requests, blocked, quota] = await Promise.all([
    db.query(
      `SELECT id,name,company,role,campus,linkedin,github,accepting,branch,graduation,bio, EXISTS(SELECT 1 FROM referrals WHERE sender=$1 AND recipient=profiles.id AND status='pending') AS pending, EXISTS(SELECT 1 FROM saved WHERE owner=$1 AND target=profiles.id) AS saved FROM profiles
 WHERE NOT EXISTS(SELECT 1 FROM hidden_pairs WHERE viewer=$1 AND hidden=profiles.id) AND verified AND listed AND id<>$1 AND ($2='' OR campus=$2)
 AND (NOT $3 OR accepting) AND strpos(lower(name||' '||company||' '||role||' '||campus||' '||branch),lower($4))>0
 AND (NOT $7 OR EXISTS(SELECT 1 FROM saved WHERE owner=$1 AND target=profiles.id)) AND ($6='' OR graduation::text=$6) ORDER BY name,id LIMIT 25 OFFSET $5`,
      [
        id,
        campus,
        p.get("available") === "true",
        q,
        offset,
        p.get("year") || "",
        p.get("saved") === "true",
      ],
    ),
    db.query(
      `SELECT r.*,((CASE WHEN r.status IN ('pending','withdrawn') THEN r.recipient ELSE r.sender END)=$1 AND NOT EXISTS(SELECT 1 FROM referral_reads WHERE member=$1 AND referral=r.id AND status=r.status)) AS unread,CASE WHEN r.status='accepted' AND p.listed THEN p.linkedin END AS contact,p.name,p.campus, r.recipient=$1 AS incoming FROM referrals r
 JOIN profiles p ON p.id=CASE WHEN r.sender=$1 THEN r.recipient ELSE r.sender END
 WHERE (r.sender=$1 OR r.recipient=$1) AND p.verified AND NOT EXISTS(SELECT 1 FROM hidden_pairs WHERE viewer=$1 AND hidden=p.id) ORDER BY coalesce(r.decided,r.created) DESC,r.id LIMIT 100`,
      [id],
    ),
    db.query(
      "SELECT id,name FROM profiles JOIN blocks ON target=id WHERE actor=$1 ORDER BY name",
      [id],
    ),
    db.query(
      "SELECT greatest(0,3-count(*)::int) AS remaining FROM referrals WHERE sender=$1 AND created>now()-interval '24 hours'",
      [id],
    ),
  ]);
  return json({
    remaining: quota.rows[0].remaining,
    blocked: blocked.rows,
    signed: true,
    me,
    people: directory.rows.slice(0, 24),
    more: directory.rows.length > 24,
    requests: requests.rows,
  });
}
export async function POST(req: Request) {
  if (
    !process.env.BETTER_AUTH_URL ||
    req.headers.get("origin") !== new URL(process.env.BETTER_AUTH_URL).origin ||
    req.headers.get("content-type") !== "application/json"
  )
    return error("Invalid origin", 403);
  const id = (await auth.api.getSession({ headers: req.headers }))?.user.id;
  if (!id) return error("Sign in first", 401);
  const parsed = action.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return error(
      "Check this field — " +
        String(parsed.error.issues[0]?.path[0] || "form") +
        ". Use full HTTPS links and fill required fields.",
    );
  const b = parsed.data;
  if (b.action === "save") {
    const listed = b.kind === "alumni" && b.listed;
    await db.query(
      `INSERT INTO profiles(id,name,campus,kind,company,role,linkedin,github,listed,accepting,branch,graduation,bio) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
 ON CONFLICT(id) DO UPDATE SET branch=$11,graduation=$12,bio=$13,name=$2,campus=$3,kind=$4,company=$5,role=$6,linkedin=$7,github=$8,listed=$9,accepting=$10,
 verified=profiles.verified AND profiles.campus=$3 AND profiles.kind=$4 AND profiles.name=$2`,
      [
        id,
        b.name,
        b.campus,
        b.kind,
        b.company,
        b.role,
        b.linkedin,
        b.github,
        listed,
        listed && b.accepting,
        b.branch,
        b.graduation,
        b.bio,
      ],
    );
    return json({ ok: true });
  }
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await (async () => {
      if (
        !(
          await client.query(
            "SELECT id FROM profiles WHERE id=$1 AND verified FOR UPDATE",
            [id],
          )
        ).rowCount
      )
        return error("Campus approval required", 403);
      if (
        b.action === "block" ||
        b.action === "bookmark" ||
        b.action === "request"
      ) {
        const target = b.action === "request" ? b.recipient : b.target;
        await client.query(
          "SELECT pg_advisory_xact_lock(hashtextextended($1,0))",
          [JSON.stringify([id, target].sort())],
        );
      }
      if (b.action === "block") {
        if (id === b.target) return error("Choose another member");
        const args = [id, b.target];
        if (!b.enabled)
          await client.query(
            "DELETE FROM blocks WHERE actor=$1 AND target=$2",
            args,
          );
        else {
          const allowed = await client.query(
            `SELECT 1 FROM profiles WHERE id=$2 AND verified AND (listed OR EXISTS(SELECT 1 FROM referrals WHERE (sender=$1 AND recipient=$2) OR (sender=$2 AND recipient=$1)))`,
            args,
          );
          if (!allowed.rowCount) return error("Member unavailable", 404);
          await client.query(
            "INSERT INTO blocks VALUES($1,$2) ON CONFLICT DO NOTHING",
            args,
          );
          await client.query(
            "DELETE FROM saved WHERE (owner=$1 AND target=$2) OR (owner=$2 AND target=$1)",
            args,
          );
          await client.query(
            `UPDATE referrals SET status=CASE WHEN sender=$1 THEN 'withdrawn' ELSE 'declined' END,decided=now() WHERE status='pending' AND ((sender=$1 AND recipient=$2) OR (sender=$2 AND recipient=$1))`,
            args,
          );
        }
        return json({ ok: true });
      }
      if (b.action === "bookmark") {
        if (b.save)
          await client.query(
            "INSERT INTO saved(owner,target) SELECT $1,id FROM profiles WHERE NOT EXISTS(SELECT 1 FROM hidden_pairs WHERE viewer=$1 AND hidden=$2) AND verified AND listed AND id=$2 AND id<>$1 ON CONFLICT DO NOTHING",
            [id, b.target],
          );
        else
          await client.query("DELETE FROM saved WHERE owner=$1 AND target=$2", [
            id,
            b.target,
          ]);
        return json({ ok: true });
      }
      if (b.action === "request") {
        if (
          b.listing &&
          !(
            await client.query(
              "SELECT id FROM jobs WHERE id=$1 AND owner=$2 AND url=$3 AND NOT closed AND deadline>=(now() at time zone 'Asia/Kolkata')::date FOR SHARE",
              [b.listing, b.recipient, b.job],
            )
          ).rowCount
        )
          return error("This posting is no longer available.", 409);
        if (id === b.recipient) return error("Choose another member");
        const recent = await client.query(
          "SELECT count(*)::int AS n FROM referrals WHERE sender=$1 AND created>now()-interval '24 hours'",
          [id],
        );
        if (recent.rows[0].n >= 3)
          return error("Daily limit reached. Try later.", 429);
        const added = await client.query(
          `INSERT INTO referrals(sender,recipient,job,note)
 SELECT $1,id,$3,$4 FROM profiles WHERE id=$2 AND verified AND listed AND accepting AND NOT EXISTS(SELECT 1 FROM hidden_pairs WHERE viewer=$1 AND hidden=$2)
 ON CONFLICT DO NOTHING`,
          [id, b.recipient, b.job, b.note],
        );
        if (!added.rowCount)
          return error("Request already pending or member unavailable.", 409);
      } else {
        const row = (
          await client.query(
            "SELECT * FROM referrals WHERE id=$1 AND (sender=$2 OR recipient=$2) FOR UPDATE",
            [b.id, id],
          )
        ).rows[0];
        if (!row || !mayDecide(id, row, b.decision))
          return error("Request cannot be updated.", 409);
        await client.query(
          "UPDATE referrals SET status=$1,decided=now() WHERE id=$2 AND status='pending'",
          [b.decision, b.id],
        );
      }
      return json({ ok: true });
    })();
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}
