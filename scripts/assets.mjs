import { cpSync } from "node:fs";
for (const dir of ["public", ".next/static"])
  cpSync(dir, ".next/standalone/" + dir, { recursive: true });
