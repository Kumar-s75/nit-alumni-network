import { z } from "zod";
import { jobHost } from "../referrals/job.ts";
import { validDeadline } from "./dates.ts";
export const kinds = ["Job", "Internship"] as const;
export const modes = ["Remote", "Hybrid", "On-site"] as const;
const text = z.string().trim().min(2).max(100);
export const posting = z.object({
  title: text,
  company: text,
  location: text,
  kind: z.enum(kinds),
  mode: z.enum(modes),
  url: z
    .string()
    .trim()
    .max(1024)
    .refine((v) => !!jobHost(v)),
  description: z.string().trim().min(20).max(2000),
  deadline: z.string().refine((v) => validDeadline(v)),
});
