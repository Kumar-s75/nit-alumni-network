"use client";
import { useEffect, useState } from "react";
type Row = {
  id: string;
  name: string;
  email: string;
  campus: string;
  kind: string;
  version: string;
  verified: boolean;
};
export default function Review() {
  const [q, search] = useState(""),
    [list, choose] = useState("pending"),
    [offset, page] = useState(0),
    [tick, refresh] = useState(0);
  const [data, set] = useState<{
      members: Row[];
      more: boolean;
      history: {
        id: string;
        name: string;
        approved: boolean;
        created: string;
        staff: string;
      }[];
    }>(),
    [message, warn] = useState(""),
    [busy, lock] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    set(undefined);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          "/api/review?" +
            new URLSearchParams({ q, list, offset: String(offset) }),
          { signal: controller.signal },
        );
        const value = await res.json();
        if (!res.ok) throw Error(value.error);
        set(value);
      } catch (e) {
        if (!controller.signal.aborted) warn(String(e));
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, list, offset, tick]);
  async function review(row: Row) {
    if (
      !confirm(
        (row.verified
          ? "Revoke access for "
          : "Confirm independent identity and campus checks for ") +
          row.name +
          " at " +
          row.campus +
          "?",
      )
    )
      return;
    lock(true);
    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          member: row.id,
          approved: !row.verified,
          version: row.version,
        }),
      });
      warn(res.ok ? "Decision recorded" : (await res.json()).error);
      refresh((n) => n + 1);
    } catch {
      warn("Review failed. Refresh before retrying.");
    } finally {
      lock(false);
    }
  }
  return (
    <main>
      <nav>
        <a href="/">Return to directory</a>
      </nav>
      <h1>Campus review</h1>
      <p>
        Verify identity, email ownership and campus affiliation through an
        independent source before approval.
      </p>
      <div className="toolbar">
        <input
          type="search"
          aria-label="Search applications"
          placeholder="Name, email or campus"
          value={q}
          onChange={(e) => {
            search(e.target.value);
            page(0);
          }}
        />
        <select
          aria-label="Approval"
          value={list}
          onChange={(e) => {
            choose(e.target.value);
            page(0);
          }}
        >
          <option value="pending">Awaiting review</option>
          <option value="approved">Approved</option>
        </select>
        <button onClick={() => refresh((n) => n + 1)}>Refresh</button>
      </div>
      <p role="status">{message}</p>
      {data?.members.length === 0 && <p>No matching members.</p>}
      {data?.members.map((r) => (
        <article key={r.id}>
          <h3>{r.name}</h3>
          <p>
            {r.email} · NIT {r.campus} · {r.kind}
          </p>
          <button disabled={busy} onClick={() => review(r)}>
            {r.verified ? "Revoke access" : "Approve affiliation"}
          </button>
        </article>
      ))}
      <div className="toolbar">
        {offset > 0 && (
          <button onClick={() => page(offset - 25)}>Previous</button>
        )}
        {data?.more && <button onClick={() => page(offset + 25)}>Next</button>}
      </div>
      {data && (
        <details>
          <summary>Latest 20 decisions</summary>
          {data.history.map((h) => (
            <p key={h.id}>
              {new Date(h.created).toLocaleString()} · {h.name} ·{" "}
              {h.approved ? "Approved" : "Revoked"} by {h.staff}
            </p>
          ))}
        </details>
      )}
    </main>
  );
}
