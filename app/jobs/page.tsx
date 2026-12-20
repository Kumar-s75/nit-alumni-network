"use client";
import { useEffect, useState, type FormEvent } from "react";
import { indiaDay } from "../../modules/jobs/dates";
import { jobHost } from "../../modules/referrals/job";
type Job = {
  pending: boolean;
  id: string;
  title: string;
  company: string;
  location: string;
  day: string;
  kind: string;
  mode: string;
  url: string;
  description: string;
  name: string;
  campus: string;
  mine: boolean;
  saved: boolean;
  applied: boolean;
  inactive: boolean;
  closed: boolean;
  accepting: boolean;
  owner: string;
};
type Feed = { alumni: boolean; canPost: boolean; jobs: Job[]; more: boolean };
export default function Board() {
  const [data, set] = useState<Feed>(),
    [error, warn] = useState(""),
    [tick, refresh] = useState(0);
  const [allowed, permit] = useState(false);
  const [revision, clearForm] = useState(0);
  const [busy, lock] = useState(false),
    [notice, announce] = useState("");
  async function send(body: object, message: string) {
    lock(true);
    warn("");
    announce("");
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await res.json();
      if (!res.ok) throw Error(result.error);
      announce(message);
      if ("action" in body && body.action === "publish") {
        clearForm((n) => n + 1);
        choose("mine");
        setSoon(false);
        page(0);
        search("");
        pickKind("");
        pickMode("");
      }
      refresh((n) => n + 1);
    } catch (e) {
      warn(e instanceof Error ? e.message : "Please retry.");
    } finally {
      lock(false);
    }
  }
  function publish(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    send(
      {
        ...Object.fromEntries(new FormData(e.currentTarget)),
        action: "publish",
      },
      "Opportunity published.",
    );
  }
  async function request(e: FormEvent<HTMLFormElement>, j: Job) {
    e.preventDefault();
    lock(true);
    warn("");
    announce("");
    try {
      const note = new FormData(e.currentTarget).get("note");
      const res = await fetch("/api/network", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "request",
          recipient: j.owner,
          job: j.url,
          note,
          listing: j.id,
        }),
      });
      if (!res.ok) throw Error((await res.json()).error);
      announce("Request sent. Follow up in Requests.");
      refresh((n) => n + 1);
    } catch (e) {
      warn(e instanceof Error ? e.message : "Unable to send request.");
    } finally {
      lock(false);
    }
  }
  const [offset, page] = useState(0);
  const [q, search] = useState(""),
    [kind, pickKind] = useState(""),
    [mode, pickMode] = useState("");
  const [view, choose] = useState("open");
  const [soon, setSoon] = useState(false);
  const params = new URLSearchParams({
    soon: String(soon),
    view,
    q,
    kind,
    mode,
    offset: String(offset),
  }).toString();
  useEffect(() => {
    const ctrl = new AbortController();
    set(undefined);
    warn("");
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/jobs?" + params, { signal: ctrl.signal });
        const json = await res.json();
        if (!res.ok) throw Error(json.error);
        if (!ctrl.signal.aborted) {
          set(json);
          permit(json.canPost);
        }
      } catch (e) {
        if (!ctrl.signal.aborted) permit(false);
        if (!ctrl.signal.aborted)
          warn(e instanceof Error ? e.message : "Unable to load opportunities");
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [params, tick]);
  return (
    <main className="board">
      <nav>
        <a href="/">Alumni directory</a>
        <a className="reviewLink" href="/?tab=requests">
          Requests
        </a>
        <button className="plain" onClick={() => refresh((n) => n + 1)}>
          Refresh
        </button>
      </nav>
      <h1>Jobs & internships</h1>
      <p>
        Opportunities shared by NIT alumni. Confirm the listing on the
        employer’s website before applying.
      </p>
      <div className="toolbar" role="group" aria-label="Job lists">
        {["open", "saved", "applied", "mine"].map((v) => (
          <button
            key={v}
            className={view === v ? "" : "plain"}
            aria-pressed={view === v}
            onClick={() => {
              choose(v);
              page(0);
            }}
          >
            {v === "mine" ? "My posts" : v[0].toUpperCase() + v.slice(1)}
          </button>
        ))}
      </div>
      <div className="toolbar">
        <input
          type="search"
          value={q}
          aria-label="Find opportunities"
          placeholder="Title, company or city"
          onChange={(e) => {
            search(e.target.value);
            page(0);
          }}
        />
        <select
          value={kind}
          aria-label="Opportunity type"
          onChange={(e) => {
            pickKind(e.target.value);
            page(0);
          }}
        >
          <option value="">Jobs and internships</option>
          <option>Job</option>
          <option>Internship</option>
        </select>
        <select
          aria-label="Workplace"
          value={mode}
          onChange={(e) => {
            pickMode(e.target.value);
            page(0);
          }}
        >
          <option value="">Any workplace</option>
          <option>Hybrid</option>
          <option>Remote</option>
          <option>On-site</option>
        </select>
      </div>
      {data?.alumni && !allowed && (
        <p>Enable directory listing in My profile to share an opportunity.</p>
      )}
      {allowed && (
        <details>
          <summary>Post an opportunity</summary>
          <form key={revision} onSubmit={publish}>
            <label>
              Role
              <input name="title" required minLength={2} maxLength={100} />
            </label>
            <label>
              Company
              <input name="company" required minLength={2} maxLength={100} />
            </label>
            <label>
              City or eligible region
              <input name="location" required minLength={2} maxLength={100} />
            </label>
            <label>
              Type
              <select name="kind">
                <option>Job</option>
                <option>Internship</option>
              </select>
            </label>
            <label>
              Workplace
              <select name="mode">
                <option>Remote</option>
                <option>Hybrid</option>
                <option>On-site</option>
              </select>
            </label>
            <label>
              Application URL
              <input
                name="url"
                type="url"
                placeholder="https://"
                required
                maxLength={1024}
              />
            </label>
            <label>
              Last day to apply (IST)
              <input
                type="date"
                name="deadline"
                required
                min={indiaDay()}
                max={indiaDay(new Date(), 180)}
              />
            </label>
            <label>
              Responsibilities and qualifications
              <textarea
                name="description"
                rows={5}
                minLength={20}
                maxLength={2000}
                required
              />
            </label>
            <button disabled={busy}>Publish opportunity</button>
          </form>
        </details>
      )}
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p role="status">Loading opportunities…</p>}
      <label>
        <input
          type="checkbox"
          checked={soon}
          onChange={(e) => {
            setSoon(e.target.checked);
            page(0);
          }}
        />{" "}
        Closing in the next 7 days
      </label>
      {data && !data.jobs.length && (
        <p role="status">
          No matching opportunities.{" "}
          <button
            onClick={() => {
              search("");
              pickKind("");
              pickMode("");
              page(0);
              choose("open");
              setSoon(false);
            }}
          >
            Show open roles
          </button>
        </p>
      )}
      <section className="listings">
        {data?.jobs.map((j) => (
          <article key={j.id}>
            <small>
              {j.kind} · {j.mode}
            </small>
            <h2>{j.title}</h2>
            <p>
              {j.inactive
                ? "Closed"
                : j.day === indiaDay()
                  ? "Closes today (IST)"
                  : j.day === indiaDay(new Date(), 1)
                    ? "Closes tomorrow (IST)"
                    : "Apply by " +
                      new Date(j.day + "T00:00:00Z").toLocaleDateString(
                        "en-IN",
                        { dateStyle: "medium", timeZone: "Asia/Kolkata" },
                      )}
            </p>
            <strong>
              {j.company} · {j.location}
            </strong>
            <p>{j.description}</p>
            <p>
              Shared by {j.name} · NIT {j.campus}
            </p>
            {!j.inactive && (
              <a href={j.url} target="_blank" rel="noreferrer">
                Apply at {jobHost(j.url)}
              </a>
            )}
            {j.mine && !j.closed && (
              <button
                disabled={busy}
                onClick={() => {
                  if (confirm("Close this posting for everyone?"))
                    send({ action: "close", id: j.id }, "Posting closed.");
                }}
              >
                Close posting
              </button>
            )}
            {!j.mine && (
              <button
                disabled={busy}
                aria-pressed={j.saved}
                onClick={() => {
                  if (
                    j.saved &&
                    j.applied &&
                    !confirm("Remove this job and its application status?")
                  )
                    return;
                  send(
                    {
                      action: j.saved ? "remove" : "track",
                      id: j.id,
                      applied: false,
                    },
                    j.saved ? "Removed from saved jobs." : "Saved privately.",
                  );
                }}
              >
                {j.saved ? "Remove from saved" : "Save job"}
              </button>
            )}
            {!j.mine && (
              <button
                className="plain"
                disabled={busy}
                onClick={() =>
                  send(
                    { action: "track", id: j.id, applied: !j.applied },
                    j.applied
                      ? "Moved back to saved."
                      : "Application recorded privately. No application was sent.",
                  )
                }
              >
                {j.applied ? "Undo applied status" : "Mark as applied"}
              </button>
            )}
            {j.pending && <p>Request pending with {j.name}</p>}
            {!j.pending && j.accepting && !j.inactive && !j.mine && (
              <details>
                <summary>Request a referral</summary>
                <form onSubmit={(e) => request(e, j)}>
                  <label>
                    Message for {j.name}
                    <textarea
                      rows={5}
                      name="note"
                      required
                      maxLength={700}
                      placeholder="Describe your experience and fit for this role."
                    />
                  </label>
                  <button disabled={busy}>Send request</button>
                </form>
              </details>
            )}
          </article>
        ))}
      </section>
      <nav aria-label="Job pages">
        {offset > 0 && (
          <button onClick={() => page(offset - 12)}>Previous</button>
        )}
        {data && <p>Page {offset / 12 + 1}</p>}
        {data?.more && <button onClick={() => page(offset + 12)}>Next</button>}
      </nav>
    </main>
  );
}
