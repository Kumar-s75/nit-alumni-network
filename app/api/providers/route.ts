import { googleConfig } from "../../../lib/google";
export const dynamic = "force-dynamic";
export function GET() {
  return Response.json(
    { google: !!googleConfig(process.env) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
