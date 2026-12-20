import assert from "node:assert/strict";
import test from "node:test";
import { jobHost } from "../modules/referrals/job.ts";
test("extract the posting domain independently of the path", () => {
  assert.equal(
    jobHost("https://jobs.example.org/open/42?source=alumni"),
    "jobs.example.org",
  );
});
test("reject malformed, insecure and credential-bearing job links", () => {
  for (const v of [
    "http://example.org",
    "https://user@example.org",
    "https://localhost",
    "bad input",
    "https://example.org/with space",
  ])
    assert.equal(jobHost(v), null);
});
