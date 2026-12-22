import { createHmac } from "node:crypto";
import { z } from "zod";
import { campuses } from "./campuses.ts";
const text = z.string().trim().min(1).max(90);
export const roster = z
  .array(
    z
      .object({
        email: z.string().trim().email().toLowerCase(),
        name: text,
        campus: text.refine((c) => campuses.includes(c)),
        branch: text,
        graduation: z.number().int().min(1950).max(2100),
        consent: z.literal(true),
        consentRef: text,
      })
      .strict(),
  )
  .min(1)
  .max(5000)
  .refine((rows) => new Set(rows.map((r) => r.email)).size === rows.length);
export function lookup(email: string) {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw Error("Missing server secret");
  return createHmac("sha256", secret)
    .update("roster-v1:" + email.trim().toLowerCase())
    .digest("hex");
}
