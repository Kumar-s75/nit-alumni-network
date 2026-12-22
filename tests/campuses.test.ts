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
import { references } from "../modules/directory/public.ts";
test("every campus has a unique citation without member contact or outreach fields", () => {
  assert.equal(references.length, 31);
  assert.equal(new Set(references.map((r) => r.source)).size, 31);
  for (const row of references) {
    assert.deepEqual(Object.keys(row).sort(), [
      "campus",
      "detail",
      "name",
      "source",
      "title",
      "url",
    ]);
    assert.ok(row.name.trim() && row.detail.trim());
    assert.equal(new URL(row.source).protocol, "https:");
    assert.notEqual(row.url, row.source);
  }
});
