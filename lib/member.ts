import { auth, db } from "./auth";
export function reply(value: unknown, status = 200) {
  return Response.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export function fail(error: string, status = 400) {
  return reply({ error }, status);
}
export async function member(req: Request) {
  const id = (await auth.api.getSession({ headers: req.headers }))?.user.id;
  if (!id) return null;
  return (
    await db.query(
      "SELECT id,kind,listed FROM profiles WHERE id=$1 AND verified",
      [id],
    )
  ).rows[0] as { id: string; kind: string; listed: boolean } | undefined;
}
export function localWrite(req: Request) {
  return (
    !!process.env.BETTER_AUTH_URL &&
    req.headers.get("origin") === new URL(process.env.BETTER_AUTH_URL).origin &&
    req.headers.get("content-type") === "application/json"
  );
}
