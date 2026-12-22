import test from "node:test";
import assert from "node:assert/strict";
import { roster } from "../modules/directory/roster.ts";
import { campuses } from "../modules/directory/campuses.ts";
const row = {
  name: "Demo",
  email: "alum@example.com",
  campus: "Rourkela",
  branch: "CSE",
  graduation: 2020,
  consent: true,
  consentRef: "fixture",
};
test("all campuses support consented roster records", () => {
  for (const campus of campuses)
    assert.ok(roster.safeParse([{ ...row, campus }]).success);
});
test("reject implicit consent, unknown institutions, duplicate addresses and privilege fields", () => {
  for (const change of [
    { consent: false },
    { campus: "Other" },
    { consentRef: "" },
    { listed: true },
    { verified: true },
  ])
    assert.ok(!roster.safeParse([{ ...row, ...change }]).success);
  assert.ok(
    !roster.safeParse([row, { ...row, email: "ALUM@example.com" }]).success,
  );
});
