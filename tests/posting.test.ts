import test from "node:test";
import assert from "node:assert/strict";
import { posting } from "../modules/jobs/input.ts";
import { indiaDay } from "../modules/jobs/dates.ts";
const item = {
  title: " Designer ",
  company: "Example",
  location: "Pune",
  kind: "Job",
  mode: "Hybrid",
  url: "https://example.org/jobs",
  description: "Collaborate with our product team.",
  deadline: indiaDay(),
};
test("posting fields are trimmed and constrained", () => {
  assert.equal(posting.parse(item).title, "Designer");
  for (const change of [
    { description: "short" },
    { url: "http://example.org" },
    { mode: "Other" },
    { title: " " },
    { deadline: indiaDay(new Date(), -1) },
  ])
    assert.ok(!posting.safeParse({ ...item, ...change }).success);
});
