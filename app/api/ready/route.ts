import { db } from "../../../lib/auth";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await db.query(
      "SELECT 1 FROM profiles,referrals,blocks,saved,reviewers,reviews,hidden_pairs,jobs,job_saves,referral_reads,roster_drafts LIMIT 0",
    );
    return Response.json(
      { ready: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { ready: false },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
