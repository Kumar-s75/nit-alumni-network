import { spawnSync } from "node:child_process";
import { lookup } from "../modules/directory/roster.ts";
import { indiaDay } from "../modules/jobs/dates.ts";
import assert from "node:assert/strict";
import { db } from "../lib/auth.ts";
const base = process.env.BETTER_AUTH_URL || "";
if (
  !/^http:\/\/127\.0\.0\.1:\d+$/.test(base) ||
  !process.env.DATABASE_URL?.endsWith("/nit_alumni_dev")
)
  throw Error("Local dev database only");
const tag = crypto.randomUUID();
const emails = ["student", "alumni"].map((k) => k + "-" + tag + "@example.com");
async function member(index: number) {
  const email = emails[index],
    name = index ? "Demo Graduate" : "Demo Student";
  const headers = { origin: base, "content-type": "application/json" };
  const signup = await fetch(base + "/api/auth/sign-up/email", {
    method: "POST",
    headers,
    body: JSON.stringify({ email, name, password: crypto.randomUUID() }),
  });
  assert.equal(signup.ok, true, "signup " + signup.status);
  const cookie = signup.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  async function call(body?: object, status = 200, query = "") {
    const res = await fetch(base + "/api/network" + query, {
      method: body ? "POST" : "GET",
      headers: { ...headers, cookie },
      body: body ? JSON.stringify(body) : undefined,
    });
    assert.equal(res.status, status, "network response " + res.status);
    return res.json();
  }
  if (index === 1) {
    const fixture = {
      email,
      name,
      campus: "Rourkela",
      branch: "Engineering",
      graduation: 2018,
      consent: true,
      consentRef: tag,
    };
    function run(mode: string, input: string) {
      const r = spawnSync(process.execPath, ["scripts/roster.ts", mode], {
        input,
        encoding: "utf8",
      });
      assert.equal(r.status, 0, r.stderr);
    }
    run("apply", JSON.stringify([fixture]));
    assert.equal((await call()).draft, undefined);
    await db.query('UPDATE "user" SET "emailVerified"=true WHERE email=$1', [
      email,
    ]);
    assert.deepEqual((await call()).draft, {
      name,
      campus: "Rourkela",
      branch: "Engineering",
      graduation: 2018,
    });
    run("withdraw", email);
    assert.equal((await call()).draft, undefined);
  }
  const profile = {
    branch: "Instrumentation",
    graduation: 2018,
    bio: "Mentoring graduates",
    action: "save",
    name,
    kind: index ? "alumni" : "student",
    campus: "Rourkela",
    role: "Engineering",
    company: tag,
    linkedin: "",
    github: "",
    listed: true,
    accepting: true,
  };
  await call(profile);
  const pending = await call();
  assert.equal(pending.me.verified, false);
  assert.equal(pending.people, undefined);
  await db.query("UPDATE profiles SET verified=true WHERE id=$1", [
    pending.me.id,
  ]);
  async function review(body?: object, status = 200) {
    const res = await fetch(base + "/api/review?q=" + tag, {
      headers: { ...headers, cookie },
      method: body ? "POST" : "GET",
      body: body ? JSON.stringify(body) : undefined,
    });
    assert.equal(res.status, status, "review response " + res.status);
    return res.json();
  }
  await review(undefined, 403);
  async function endpoint(path: string, body?: object, status = 200) {
    const res = await fetch(base + "/api/" + path, {
      headers: { ...headers, cookie },
      method: body ? "POST" : "GET",
      body: body ? JSON.stringify(body) : undefined,
    });
    assert.equal(res.status, status, path + " returned " + res.status);
    return res.json();
  }
  return Object.assign(call, { review, profile, endpoint });
}
try {
  const student = await member(0),
    alum = await member(1);
  const grad = (await alum()).me;
  assert.ok(
    (await student()).people.some((p: { id: string }) => p.id === grad.id),
  );
  const item = {
    action: "publish",
    title: "Product Engineer",
    company: tag,
    location: "Mumbai",
    kind: "Job",
    mode: "Hybrid",
    deadline: indiaDay(),
    description: "Design developer tools with the platform team.",
    url: "https://example.org/jobs/" + tag,
  };
  await student.endpoint("jobs", item, 403);
  await alum.endpoint(
    "jobs",
    { ...item, deadline: indiaDay(new Date(), -1) },
    400,
  );
  const listing = await alum.endpoint("jobs", item, 201);
  await alum.endpoint("jobs", item, 409);
  const feed = "jobs?q=" + tag;
  assert.equal((await student.endpoint(feed)).jobs[0].id, listing.id);
  assert.equal(
    (await student.endpoint(feed + "&kind=Internship")).jobs.length,
    0,
  );
  const track = { action: "track", id: listing.id, applied: true };
  await student.endpoint("jobs", track);
  assert.equal((await student.endpoint(feed + "&view=applied")).jobs.length, 1);
  assert.equal((await alum.endpoint(feed + "&view=saved")).jobs.length, 0);
  const close = { action: "close", id: listing.id };
  await student.endpoint("jobs", close, 404);
  const match = await student(undefined, 200, "?q=" + tag + "&year=2018");
  assert.equal(match.people[0].branch, "Instrumentation");
  assert.equal(
    (await student(undefined, 200, "?q=" + tag + "&year=2019")).people.length,
    0,
  );
  await alum({ ...alum.profile, listed: false });
  assert.equal((await student.endpoint(feed)).jobs.length, 0);
  await alum.endpoint("jobs", item, 403);
  assert.equal((await student(undefined, 200, "?q=" + tag)).people.length, 0);
  await alum(alum.profile);
  const bookmark = { action: "bookmark", target: grad.id, save: true };
  await student(bookmark);
  assert.equal(
    (await student()).people.find((p: { id: string }) => p.id === grad.id)
      .saved,
    true,
  );
  await student({ ...bookmark, save: false });
  assert.equal(
    (await student()).people.find((p: { id: string }) => p.id === grad.id)
      .saved,
    false,
  );
  const request = {
    action: "request",
    recipient: grad.id,
    job: "https://example.com/job",
    note: "Local test",
  };
  await student({ ...request, job: "http://example.org" }, 400);
  await student({ ...request, recipient: (await student()).me.id }, 400);
  await student({ ...request, note: " " }, 400);
  await student({ ...request, listing: listing.id }, 409);
  await student({ ...request, listing: listing.id, job: item.url });
  await student(request, 409);
  assert.equal((await student.endpoint(feed)).jobs[0].pending, true);
  assert.equal((await student.endpoint(feed + "&soon=true")).jobs.length, 1);
  const incoming = (await alum()).requests[0];
  assert.ok(incoming.incoming);
  assert.ok(incoming.unread);
  assert.equal((await student()).requests[0].unread, false);
  const receipt = [{ id: incoming.id, status: "pending" }];
  await alum.endpoint("read", receipt);
  assert.equal((await alum()).requests[0].unread, false);
  const decision = { action: "decide", id: incoming.id, decision: "accepted" };
  await student(decision, 409);
  await alum(decision);
  assert.equal((await student.endpoint("read", receipt)).count, 0);
  assert.equal((await student()).requests[0].unread, true);
  await student.endpoint("read", [{ id: incoming.id, status: "accepted" }]);
  assert.equal((await student()).requests[0].unread, false);
  assert.equal((await student()).requests[0].status, "accepted");
  const block = { action: "block", target: grad.id, enabled: true };
  await student(block);
  assert.equal(
    (await student()).people.some((p: { id: string }) => p.id === grad.id),
    false,
  );
  assert.equal((await alum()).requests.length, 0);
  await student(request, 409);
  assert.equal((await student.endpoint(feed)).jobs.length, 0);
  await student.endpoint("jobs", track, 404);
  await student({ ...block, enabled: false });
  await alum.endpoint("jobs", close);
  assert.equal(
    (await student.endpoint(feed + "&view=saved&soon=true")).jobs.length,
    0,
  );
  await student({ ...request, listing: listing.id, job: item.url }, 409);
  assert.equal((await student.endpoint(feed)).jobs.length, 0);
  assert.equal(
    (await student.endpoint(feed + "&view=saved")).jobs[0].inactive,
    true,
  );
  await student.endpoint("jobs", { action: "remove", id: listing.id });
  assert.equal((await student.endpoint(feed + "&view=saved")).jobs.length, 0);
  assert.equal((await alum()).requests.length, 1);
  for (let i = 0; i < 2; i++) {
    await student(request);
    const latest = (await student()).requests[0];
    await student({ action: "decide", decision: "withdrawn", id: latest.id });
    await alum({ action: "decide", decision: "accepted", id: latest.id }, 409);
  }
  assert.equal((await student()).remaining, 0);
  await student(request, 429);
  const studentId = (await student()).me.id;
  await db.query("INSERT INTO reviewers VALUES($1)", [grad.id]);
  const version = (
    await db.query("SELECT xmin::text AS version FROM profiles WHERE id=$1", [
      studentId,
    ])
  ).rows[0].version;
  const change = { member: studentId, version, approved: false };
  await alum.review({ ...change, member: grad.id }, 403);
  await alum.review(change);
  assert.equal((await student()).me.verified, false);
  await student(request, 403);
  await student.endpoint("jobs", undefined, 403);
  await student.endpoint("read", receipt, 403);
  await alum.review({ ...change, approved: true }, 409);
  const queue = await alum.review();
  const row = queue.members.find((p: { id: string }) => p.id === studentId);
  await alum.review({ ...change, approved: true, version: row.version });
  assert.equal((await student()).me.verified, true);
  assert.equal((await alum.review()).history[0].approved, true);
  console.log(
    "PASS: registration, review, visibility, request, duplicate prevention, participant decisions",
  );
} finally {
  await db.query("DELETE FROM roster_drafts WHERE lookup=$1", [
    lookup(emails[1]),
  ]);
  await db.query('DELETE FROM "user" WHERE email=ANY($1::text[])', [emails]);
  await db.end();
}
