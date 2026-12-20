import test from "node:test";
import assert from "node:assert/strict";
import { indiaDay, validDeadline } from "../modules/jobs/dates.ts";
const now = new Date("2026-12-31T18:30:00Z");
test("deadlines use India time at the year boundary", () => {
  assert.equal(indiaDay(now), "2027-01-01");
  assert.equal(indiaDay(new Date(+now - 1)), "2026-12-31");
});
test("posting window includes today and day 180", () => {
  for (const n of [0, 180]) assert.ok(validDeadline(indiaDay(now, n), now));
  for (const value of [
    "2027-02-29",
    "bad",
    indiaDay(now, -1),
    indiaDay(now, 181),
  ])
    assert.ok(!validDeadline(value, now));
});
