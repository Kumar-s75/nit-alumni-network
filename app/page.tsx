"use client";
import GoogleSignIn from "./GoogleSignIn";
import { jobHost } from "../modules/referrals/job";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { GraduationCap, Search, X, Inbox, LogOut } from "lucide-react";
import { references } from "../modules/directory/public";
import { campuses } from "../modules/directory/campuses";
type Person = {
  pending?: boolean;
  saved?: boolean;
  branch?: string;
  graduation?: number;
  bio?: string;
  id: string;
  name: string;
  campus: string;
  company: string;
  role: string;
  accepting: boolean;
  linkedin?: string;
  github?: string;
};
type Profile = Person & {
  reviewer?: boolean;
  verified: boolean;
  kind: string;
  listed: boolean;
};
type Referral = {
  unread: boolean;
  contact?: string;
  created: string;
  decided?: string;
  campus: string;
  sender: string;
  recipient: string;
  id: string;
  name: string;
  incoming: boolean;
  status: string;
  job: string;
  note: string;
};
type Data = {
  draft?: { name: string; campus: string; branch: string; graduation: number };
  remaining?: number;
  blocked?: { id: string; name: string }[];
  signed: boolean;
  me?: Profile;
  people?: Person[];
  more?: boolean;
  requests?: Referral[];
};
const options = campuses.map((c) => <option key={c}>{c}</option>);
export default function Home() {
  const [library, filterLibrary] = useState("");
  const modal = useRef<HTMLDialogElement>(null);
  const [data, set] = useState<Data>(),
    [q, search] = useState(""),
    [campus, choose] = useState(""),
    [available, toggle] = useState(false),
    [saved, setSaved] = useState(false),
    [year, setYear] = useState(""),
    [offset, page] = useState(0),
    [refresh, reload] = useState(0);
  const [length, setLength] = useState(0),
    [job, changeJob] = useState(""),
    [mode, show] = useState(""),
    [selected, select] = useState<Person>(),
    [kind, change] = useState("alumni"),
    [error, warn] = useState(""),
    [busy, lock] = useState(false),
    [direction, filterDirection] = useState("all"),
    [status, filterStatus] = useState("all"),
    [inbox, view] = useState(false);
  const me = data?.me,
    live = !!me?.verified;
  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          "/api/network?" +
            new URLSearchParams({
              q,
              campus,
              available: String(available),
              saved: String(saved),
              year,
              offset: String(offset),
            }),
          { signal: ctrl.signal },
        );
        if (!res.ok) throw Error();
        const value = await res.json();
        if (!ctrl.signal.aborted) set(value);
      } catch {
        if (!ctrl.signal.aborted) set(undefined);
        if (!ctrl.signal.aborted)
          warn("Unable to load members. Refresh to retry.");
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q, campus, available, saved, year, offset, refresh]);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("tab") === "requests")
      view(true);
  }, []);
  const [onlyNew, showNew] = useState(false);
  const threads = data?.requests
    ?.filter((r) => !onlyNew || r.unread)
    .filter(
      (r) =>
        (direction === "all" || r.incoming === (direction === "received")) &&
        (status === "all" || status === r.status),
    );
  const unread = data?.requests?.filter((r) => r.unread).length || 0;
  const pending =
    data?.requests?.filter((r) => r.incoming && r.status === "pending")
      .length || 0;
  useEffect(() => {
    function sync() {
      if (document.visibilityState === "visible") reload((n) => n + 1);
    }
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);
  const people = live ? data?.people || [] : [];
  const publicMatches = references.filter(
    (r) =>
      (!campus || campus === r.campus) &&
      [r.name, r.detail, r.campus]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  function draft(p: Person) {
    return (
      "Hi " +
      p.name.split(" ")[0] +
      ", I’m " +
      (me?.name || "a fellow NIT member") +
      ". Would you consider referring me for this role at " +
      p.company +
      "? My relevant experience includes "
    );
  }
  function open(title: string, p?: Person) {
    warn("");
    setLength(p ? draft(p).length : 0);
    changeJob("");
    select(p);
    show(title);
    change(me?.kind || "alumni");
    modal.current?.showModal();
  }
  async function post(body: object, url = "/api/network") {
    lock(true);
    warn("");
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const msg = await res.json();
        warn(msg.message || msg.error || "Please try again.");
        return;
      }
      modal.current?.close();
      show("");
      page(0);
      reload((n) => n + 1);
      if (url.includes("auth")) {
        set(undefined);
        view(false);
      }
      if ("action" in body && body.action === "request") {
        filterStatus("all");
        showNew(false);
        filterDirection("sent");
        view(true);
      }
    } catch {
      warn("Unable to complete this action. Please retry.");
    } finally {
      lock(false);
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    if (mode === "Join network") return post(f, "/api/auth/sign-up/email");
    if (mode === "Sign in") return post(f, "/api/auth/sign-in/email");
    if (mode === "My profile")
      return post({
        ...f,
        action: "save",
        listed: !!f.listed,
        accepting: !!f.accepting,
      });
    return post({ ...f, action: "request", recipient: selected?.id });
  }
  function markRead(items: Referral[]) {
    return post(
      items.map(({ id, status }) => ({ id, status })),
      "/api/read",
    );
  }
  function block(target: string) {
    if (
      confirm(
        "Hide both profiles, remove mutual saves and close any pending requests?",
      )
    )
      post({ action: "block", target, enabled: true });
  }
  useEffect(() => {
    if (new URLSearchParams(location.search).get("login") === "failed") {
      history.replaceState(null, "", "/");
      open("Sign in");
      warn(
        "Google sign-in was cancelled or unavailable. Existing members can use their original sign-in method.",
      );
    }
  }, []);
  const entry = data?.signed ? "My profile" : "Join network";
  return (
    <>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header>
        <nav>
          <strong>
            <GraduationCap /> NIT Alumni Network
          </strong>
          <a href="#directory" onClick={() => view(false)}>
            Directory
          </a>
          <a href="#resources">Campus links</a>
          {live && (
            <a className="reviewLink" href="/jobs">
              Jobs
            </a>
          )}
          {live && me?.reviewer && (
            <a className="reviewLink" href="/review">
              Review
            </a>
          )}
          {live && (
            <button
              className="plain"
              onClick={() => {
                view(!inbox);
                reload((n) => n + 1);
              }}
            >
              <Inbox size={18} />
              {inbox
                ? "Directory"
                : unread
                  ? "Requests (" + unread + ")"
                  : "Requests"}
            </button>
          )}
          {!data?.signed && (
            <button className="plain" onClick={() => open("Sign in")}>
              Sign in
            </button>
          )}
          <button onClick={() => open(entry)}>{entry}</button>
          {data?.signed && (
            <button
              className="plain"
              title="Sign out"
              aria-label="Sign out"
              onClick={() => post({}, "/api/auth/sign-out")}
            >
              <LogOut size={18} />
            </button>
          )}
        </nav>
      </header>
      <main id="content" tabIndex={-1}>
        <section className="hero">
          <div>
            <small>ACROSS 31 NITs</small>
            <h1>
              Find your <em>NIT network.</em>
            </h1>
            <p>Connect with alumni for career advice and job referrals.</p>
          </div>
          <img src="/campus.svg" alt="" />
        </section>
        {error && !mode && <p role="alert">{error}</p>}
        {live && (
          <div className="toolbar">
            <p>
              Signed in as {me?.name} · NIT {me?.campus} · {me?.kind}
            </p>
            <button className="plain" onClick={() => reload((n) => n + 1)}>
              Refresh network
            </button>
          </div>
        )}
        {data?.signed && !live && (
          <aside>
            {me
              ? "Your campus affiliation is awaiting review. You can edit your profile while you wait."
              : "Complete your profile to request campus approval."}{" "}
            <button onClick={() => open(entry)}>{entry}</button>
            <button onClick={() => reload((n) => n + 1)}>Check status</button>
          </aside>
        )}
        {live && !!data?.blocked?.length && (
          <details>
            <summary>Blocked members ({data.blocked.length})</summary>
            {data.blocked.map((p) => (
              <div className="toolbar" key={p.id}>
                {p.name}
                <button
                  disabled={busy}
                  onClick={() =>
                    post({ action: "block", target: p.id, enabled: false })
                  }
                >
                  Unblock
                </button>
              </div>
            ))}
          </details>
        )}
        {live && inbox ? (
          <section>
            <h2>Referral requests</h2>
            <p role="status">
              {unread} unread · {pending} awaiting your decision
            </p>
            <button className="plain" onClick={() => view(false)}>
              Back to directory
            </button>
            <div className="toolbar">
              <select
                aria-label="Direction"
                value={direction}
                onChange={(e) => filterDirection(e.target.value)}
              >
                <option value="all">All requests</option>
                <option value="received">Received</option>
                <option value="sent">Sent</option>
              </select>
              <select
                aria-label="Decision"
                value={status}
                onChange={(e) => filterStatus(e.target.value)}
              >
                <option value="all">All statuses</option>
                {["pending", "accepted", "declined", "withdrawn"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="toolbar">
              <label>
                <input
                  type="checkbox"
                  checked={onlyNew}
                  onChange={(e) => showNew(e.target.checked)}
                />{" "}
                Unread only
              </label>
              {threads?.some((r) => r.unread) && (
                <button
                  disabled={busy}
                  onClick={() => markRead(threads.filter((r) => r.unread))}
                >
                  Mark shown as read
                </button>
              )}
            </div>
            {!threads?.length && <p>No matching requests.</p>}
            {threads?.map((r) => (
              <article key={r.id} className={r.unread ? "unread" : ""}>
                {r.unread && <strong>New update</strong>}
                <small>
                  {r.incoming ? "RECEIVED" : "SENT"} · {r.status}
                </small>
                <h3>{r.name}</h3>
                {r.unread && (
                  <button disabled={busy} onClick={() => markRead([r])}>
                    Mark as read
                  </button>
                )}
                <button
                  className="plain"
                  onClick={() => block(r.incoming ? r.sender : r.recipient)}
                >
                  Block member
                </button>
                <p>
                  NIT {r.campus} · Sent{" "}
                  {new Date(r.created).toLocaleDateString("en-IN")}
                  {r.decided &&
                    " · Updated " +
                      new Date(r.decided).toLocaleDateString("en-IN")}
                </p>
                <p>{r.note}</p>
                {r.contact && (
                  <a href={r.contact} target="_blank" rel="noreferrer">
                    Connect on LinkedIn
                  </a>
                )}
                <a href={r.job} target="_blank" rel="noreferrer">
                  {new URL(r.job).hostname} · Job posting
                </a>
                {r.status === "pending" &&
                  (r.incoming ? ["accepted", "declined"] : ["withdrawn"]).map(
                    (decision, i) => (
                      <button
                        key={decision}
                        disabled={busy}
                        onClick={() =>
                          post({ action: "decide", id: r.id, decision })
                        }
                      >
                        {r.incoming ? (i ? "Decline" : "Accept") : "Withdraw"}
                      </button>
                    ),
                  )}
              </article>
            ))}
          </section>
        ) : (
          <section id="directory">
            <h2>Alumni directory</h2>
            <div className="filters">
              {live && (
                <input
                  aria-label="Graduation year"
                  type="number"
                  min={1950}
                  max={2100}
                  placeholder="Class year"
                  value={year}
                  onChange={(e) => {
                    setYear(e.target.value);
                    page(0);
                  }}
                />
              )}
              <Search size={20} />
              <input
                type="search"
                aria-label="Search alumni"
                placeholder={
                  live
                    ? "Name, company, role, campus or branch"
                    : "Search name, campus, discipline or year"
                }
                value={q}
                onChange={(e) => {
                  search(e.target.value);
                  page(0);
                }}
              />
              <select
                aria-label="Campus"
                value={campus}
                onChange={(e) => {
                  choose(e.target.value);
                  page(0);
                }}
              >
                <option value="">All NITs</option>
                {options}
              </select>
              {live && (
                <label>
                  <input
                    type="checkbox"
                    checked={available}
                    onChange={(e) => {
                      toggle(e.target.checked);
                      page(0);
                    }}
                  />{" "}
                  Open to referrals
                </label>
              )}
            </div>
            <p className="note">
              {live
                ? "Only alumni who opted in appear here. Requests left in your rolling 24 hours: " +
                  data?.remaining
                : "Public institute and alumni references. These people have not been listed as available for referrals."}
            </p>
            <div className="toolbar">
              {live && (
                <label>
                  <input
                    type="checkbox"
                    checked={saved}
                    onChange={(e) => {
                      setSaved(e.target.checked);
                      page(0);
                    }}
                  />{" "}
                  Saved only
                </label>
              )}
              <span role="status">
                {live ? people.length : publicMatches.length} results
              </span>
              <button
                className="plain"
                onClick={() => {
                  setSaved(false);
                  search("");
                  choose("");
                  setYear("");
                  toggle(false);
                  page(0);
                }}
              >
                Clear filters
              </button>
            </div>
            <div id="cards">
              {!live &&
                publicMatches.slice(offset, offset + 9).map((r) => (
                  <article key={r.campus} className="profileCard publicRecord">
                    <small>PUBLIC SOURCE</small>
                    <h3>{r.name}</h3>
                    <strong>NIT {r.campus}</strong>
                    <p>{r.detail}</p>
                    <a href={r.source} target="_blank" rel="noreferrer">
                      View source ·{" "}
                      {new URL(r.source).hostname.replace(/^www\./, "")}
                    </a>
                    <a href={r.url} target="_blank" rel="noreferrer">
                      {r.title}
                    </a>
                  </article>
                ))}
              {people.map((p) => (
                <article className="profileCard" key={p.id}>
                  <b>
                    {p.name
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((n) => n[0])
                      .join("")}
                  </b>
                  <small>VERIFIED CAMPUS</small>
                  <h3>{p.name}</h3>
                  {live && (
                    <button
                      disabled={busy}
                      aria-pressed={!!p.saved}
                      onClick={() =>
                        post({
                          action: "bookmark",
                          target: p.id,
                          save: !p.saved,
                        })
                      }
                    >
                      {p.saved ? "Remove from saved" : "Save profile"}
                    </button>
                  )}
                  <p>
                    {p.role} at {p.company}
                  </p>
                  <p>
                    NIT {p.campus}
                    {p.graduation ? " · Class of " + p.graduation : ""}
                  </p>
                  {p.branch && <p>{p.branch}</p>}
                  {p.bio && <p>{p.bio}</p>}
                  <strong>
                    {p.accepting ? "Open to referrals" : "Networking only"}
                  </strong>
                  {p.linkedin && (
                    <a href={p.linkedin} target="_blank" rel="noreferrer">
                      LinkedIn
                    </a>
                  )}
                  {p.github && (
                    <a href={p.github} target="_blank" rel="noreferrer">
                      GitHub
                    </a>
                  )}
                  {live && data?.remaining === 0 && !p.pending ? (
                    <p>Daily request limit reached</p>
                  ) : p.pending ? (
                    <p>Referral request pending</p>
                  ) : (
                    p.accepting && (
                      <button onClick={() => open("Request referral", p)}>
                        Request referral
                      </button>
                    )
                  )}
                  {live && (
                    <details>
                      <summary>Privacy options</summary>
                      <button className="plain" onClick={() => block(p.id)}>
                        Block member
                      </button>
                    </details>
                  )}
                </article>
              ))}
              {!(live ? people.length : publicMatches.length) && (
                <p>
                  No matching alumni yet. Try another campus or search term.
                </p>
              )}
            </div>
            {!live && (
              <div className="toolbar">
                {offset > 0 && (
                  <button onClick={() => page(Math.max(0, offset - 9))}>
                    Previous
                  </button>
                )}
                {offset + 9 < publicMatches.length && (
                  <button onClick={() => page(offset + 9)}>Next</button>
                )}
              </div>
            )}
            {live && offset > 0 && (
              <button onClick={() => page(offset - 24)}>Previous</button>
            )}
            {live && data?.more && (
              <button onClick={() => page(offset + 24)}>Next</button>
            )}
          </section>
        )}
        <section id="resources">
          <h2>Campus resources</h2>
          <p>
            Explore all 31 NITs. Some external directories require a separate
            login. Public citations do not imply network membership.
          </p>
          <input
            aria-label="Search campus resources"
            type="search"
            placeholder="Find an institute or name"
            value={library}
            onChange={(e) => filterLibrary(e.target.value)}
          />
          <div className="campusGrid">
            {references
              .filter((r) =>
                (r.campus + " " + r.name)
                  .toLowerCase()
                  .includes(library.trim().toLowerCase()),
              )
              .map((r) => (
                <details key={r.campus}>
                  <summary>NIT {r.campus}</summary>
                  <p>
                    {r.name} · {r.detail}
                  </p>
                  <a href={r.source} target="_blank" rel="noreferrer">
                    Public reference
                  </a>
                  <a href={r.url} target="_blank" rel="noreferrer">
                    {r.title}
                  </a>
                </details>
              ))}
          </div>
        </section>
      </main>
      <dialog
        aria-labelledby="dialogTitle"
        ref={modal}
        onCancel={() => show("")}
      >
        <button
          aria-label="Close dialog"
          id="close"
          onClick={() => {
            modal.current?.close();
            show("");
          }}
        >
          <X size={18} />
        </button>
        <h2 id="dialogTitle">{mode}</h2>
        {(mode === "Join network" || mode === "Sign in") && <GoogleSignIn />}
        <form key={mode} onSubmit={submit}>
          {mode === "Join network" && (
            <label>
              Full name
              <input name="name" required maxLength={90} />
            </label>
          )}
          {["Join network", "Sign in"].includes(mode) && (
            <>
              <label>
                Email
                <input
                  type="email"
                  autoComplete="email"
                  name="email"
                  required
                />
              </label>
              <label>
                Password (10+ characters)
                <input
                  name="password"
                  type="password"
                  autoComplete={
                    mode === "Sign in" ? "current-password" : "new-password"
                  }
                  required
                  minLength={10}
                />
              </label>
            </>
          )}
          {mode === "My profile" && (
            <>
              <label>
                Full name
                {!me && data?.draft && (
                  <p className="note">
                    Your verified email matches an alumni roster. Review these
                    suggestions. Listing and referrals are optional.
                  </p>
                )}
                <input
                  name="name"
                  required
                  defaultValue={me?.name ?? data?.draft?.name}
                />
              </label>
              <label>
                Campus
                <select
                  name="campus"
                  required
                  defaultValue={me?.campus || data?.draft?.campus || ""}
                >
                  <option value="">Select your institute</option>
                  {options}
                </select>
              </label>
              <label>
                Membership
                <select
                  name="kind"
                  value={kind}
                  onChange={(e) => change(e.target.value)}
                >
                  <option value="alumni">Alumni</option>
                  <option value="student">Student</option>
                </select>
              </label>
              <label>
                {kind === "student" ? "Branch" : "Role"}
                <input name="role" required defaultValue={me?.role} />
              </label>
              <label>
                {kind === "student" ? "Graduation year" : "Company"}
                <input name="company" required defaultValue={me?.company} />
              </label>
              {kind === "alumni" && (
                <>
                  <label>
                    Introduction
                    <textarea
                      name="bio"
                      maxLength={300}
                      defaultValue={me?.bio}
                      placeholder="What can you help with?"
                    />
                  </label>
                  <label>
                    Branch
                    <input
                      name="branch"
                      maxLength={90}
                      defaultValue={me?.branch ?? data?.draft?.branch}
                    />
                  </label>
                  <label>
                    Graduation year
                    <input
                      type="number"
                      name="graduation"
                      min={1950}
                      max={2100}
                      defaultValue={me?.graduation ?? data?.draft?.graduation}
                    />
                  </label>
                </>
              )}
              <label>
                LinkedIn URL
                <input
                  type="url"
                  placeholder="https://www.linkedin.com/in/your-name"
                  name="linkedin"
                  defaultValue={me?.linkedin}
                />
              </label>
              <label>
                GitHub URL
                <input
                  type="url"
                  placeholder="https://github.com/username"
                  name="github"
                  defaultValue={me?.github}
                />
              </label>
              {kind === "alumni" && (
                <>
                  <label>
                    <input
                      type="checkbox"
                      name="listed"
                      defaultChecked={me?.listed}
                    />{" "}
                    List me for approved members
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      name="accepting"
                      defaultChecked={me?.accepting}
                    />{" "}
                    Accept referral requests when listed
                  </label>
                </>
              )}
              <p className="note">
                Changing name, campus or membership requires a new review.
              </p>
            </>
          )}
          {selected && (
            <>
              <p>
                To {selected.name} at {selected.company}
              </p>
              <label>
                Job posting
                <input
                  type="url"
                  name="job"
                  placeholder="https://"
                  value={job}
                  onChange={(e) => changeJob(e.target.value)}
                  required
                />
                {job && (
                  <small>
                    {jobHost(job) ||
                      "Use an HTTPS job link without embedded credentials."}
                  </small>
                )}
              </label>
              <label>
                Message
                <textarea
                  name="note"
                  onChange={(e) => setLength(e.target.value.length)}
                  required
                  rows={5}
                  maxLength={700}
                  defaultValue={draft(selected)}
                />
                <small>{700 - length} characters remaining</small>
              </label>
            </>
          )}
          {error && <p role="alert">{error}</p>}
          {
            <button disabled={busy}>
              {busy
                ? "Working…"
                : mode === "My profile"
                  ? "Save profile"
                  : mode}
            </button>
          }
        </form>
      </dialog>
    </>
  );
}
