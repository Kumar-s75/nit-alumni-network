"use client";
import { useEffect, useState, type FormEvent } from "react";
import { indiaDay } from "../../modules/jobs/dates";
import { jobHost } from "../../modules/referrals/job";
type Job = {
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
  accepting: boolean;
  owner: string;
};
type Feed = { canPost: boolean; jobs: Job[]; more: boolean };
export default function Board() {
  const [data, set] = useState<Feed>(),
    [error, warn] = useState(""),
    [tick, refresh] = useState(0);
  const [offset, page] = useState(0);
  const [q, search] = useState(""),
    [kind, pickKind] = useState(""),
    [mode, pickMode] = useState("");
  const [view, choose] = useState("open");
  const params = new URLSearchParams({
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
        if (!ctrl.signal.aborted) set(json);
      } catch (e) {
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
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p role="status">Loading opportunities…</p>}
      {data && !data.jobs.length && (
        <p role="status">No matching opportunities.</p>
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
