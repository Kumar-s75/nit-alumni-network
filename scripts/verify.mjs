import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
import { createServer } from "node:net";
const probe = createServer();
probe.listen(0, "127.0.0.1");
await once(probe, "listening");
const port = String(probe.address().port);
const origin = "http://127.0.0.1:" + port;
process.env.BETTER_AUTH_URL = origin;
probe.close();
await once(probe, "close");
const server = spawn(
  process.execPath,
  ["--env-file=.env.local", ".next/standalone/server.js"],
  {
    stdio: "inherit",
    env: { ...process.env, PORT: port, HOSTNAME: "127.0.0.1" },
  },
);
try {
  let ready = false;
  for (let i = 0; i < 40 && !ready; i++) {
    if (server.exitCode !== null) throw Error("Server stopped");
    await wait(250);
    ready = await fetch(origin + "/api/ready", {
      signal: AbortSignal.timeout(2000),
    })
      .then((r) => r.ok)
      .catch(() => false);
  }
  if (!ready) throw Error("Readiness failed");
  for (const [path, heading] of [
    ["/", "Alumni directory"],
    ["/jobs", "Jobs &amp; internships"],
    ["/review", "Campus review"],
  ]) {
    const response = await fetch(origin + path);
    if (!response.ok || !(await response.text()).includes(heading))
      throw Error("Invalid page " + path);
  }
  if ((await fetch(origin + "/api/jobs")).status !== 403)
    throw Error("Guest access check failed");
  const child = spawn(
    process.execPath,
    ["--env-file=.env.local", "scripts/smoke.ts"],
    { stdio: "inherit" },
  );
  const [code] = await once(child, "exit");
  if (code !== 0) throw Error("Integration checks failed");
} finally {
  server.kill();
}
