import test from "node:test";
import assert from "node:assert/strict";
import { campuses, resources } from "../modules/directory/campuses.ts";
test("31 distinct campuses with HTTPS resources mapped to existing entries", () => {
  assert.equal(new Set(campuses).size, 31);
  for (const r of resources) {
    assert.ok(campuses.includes(r.campus));
    assert.equal(new URL(r.url).protocol, "https:");
  }
});
