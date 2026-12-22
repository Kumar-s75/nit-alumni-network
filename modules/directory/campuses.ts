import { references } from "./public.ts";
export const campuses = references.map((r) => r.campus);
export const resources = references.map(({ campus, title, url }) => ({
  campus,
  title,
  url,
}));
