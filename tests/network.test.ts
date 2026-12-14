import test from "node:test";
import assert from "node:assert/strict";
import { mayDecide } from "../modules/referrals/policy.ts";
import { socialUrl } from "../modules/profiles/social.ts";
test("only participants can take their own actions on pending requests", () => {
  const r = { sender: "s", recipient: "a", status: "pending" } as const;
  assert.ok(mayDecide("a", r, "accepted"));
  assert.ok(mayDecide("s", r, "withdrawn"));
  assert.ok(!mayDecide("s", r, "accepted"));
  assert.ok(!mayDecide("x", r, "declined"));
  assert.ok(!mayDecide("a", { ...r, status: "accepted" }, "declined"));
});
test("profile links are platform specific", () => {
  assert.ok(socialUrl("linkedin", "https://www.linkedin.com/in/example"));
  assert.equal(
    socialUrl("github", "https://github.com.example.org/user"),
    null,
  );
});
