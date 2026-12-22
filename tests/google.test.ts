import test from "node:test";
import assert from "node:assert/strict";
import { googleConfig } from "../lib/google.ts";
const env = {
  GOOGLE_CLIENT_ID: "example",
  GOOGLE_CLIENT_SECRET: "fixture",
  BETTER_AUTH_URL: "http://127.0.0.1:4181",
};
test("all three Google settings are required", () => {
  for (const k of Object.keys(env))
    assert.equal(googleConfig({ ...env, [k]: " " }), undefined);
});
test("Google uses account selection", () =>
  assert.equal(googleConfig(env)?.prompt, "select_account"));
