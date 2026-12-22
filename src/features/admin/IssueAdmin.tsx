"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { useSession } from "@/features/auth/session";
import { occasionLabel, type Occasion } from "@/features/cover-story/model";
import { browserClient } from "@/lib/supabase/client";

type Row = { id: string; slug: string; honoree: string; occasion: Occasion; unlocked: boolean; published: boolean; created_at: string };

async function call(path: string, init?: RequestInit) {
  const { data } = (await browserClient()?.auth.getSession()) ?? { data: { session: null } };
  const token = data.session?.access_token;
  const res = await fetch(path, {
    ...init,
    headers: { ...(init?.headers ?? {}), "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof body.error === "string" ? body.error : "Something went wrong.");
  return body;
}

export function IssueAdmin() {
  const session = useSession();
  const userId = session.status === "in" ? session.user.id : null;
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function load(term: string) {
    setError(null);
    try {
      const body = await call(`/api/admin/issues?q=${encodeURIComponent(term)}`);
      setRows(body.issues as Row[]);
    } catch (e) {
      setRows([]);
      setError((e as Error).message);
    }
  }

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    (async () => {
      try {
        const body = await call("/api/admin/issues");
        if (alive) setRows(body.issues as Row[]);
      } catch (e) {
        if (!alive) return;
        setRows([]);
        setError((e as Error).message);
      }
    })();
    return () => {
      alive = false;
    };
  }, [userId]);

  async function toggle(row: Row) {
    setBusy(row.id);
    setError(null);
    try {
      const body = await call("/api/admin/issues", { method: "POST", body: JSON.stringify({ id: row.id, unlocked: !row.unlocked }) });
      setRows((list) => list?.map((r) => (r.id === row.id ? (body.issue as Row) : r)) ?? null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="flex flex-col gap-6 pt-4 pb-16 lg:max-w-[880px] lg:pt-10">
      <div className="flex flex-col gap-3">
        <h1 className="display text-[40px] sm:text-[52px]">Unlock an issue</h1>
        <p className="max-w-[52ch] text-[15px] leading-[1.55] font-medium text-muted">
          Once they&apos;ve paid on WhatsApp, find their issue by the code in their message and unlock it. They can then publish it.
        </p>
      </div>
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          load(q);
        }}
      >
        <label htmlFor="admin-q" className="sr-only">
          Issue code or name
        </label>
        <Input id="admin-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Issue code or name" className="sm:flex-1" />
        <Button type="submit" variant="ink" size="lg">
          Search
        </Button>
      </form>
      {error && (
        <p role="alert" className="text-[14px] font-bold text-pop">
          {error}
        </p>
      )}
      {rows && rows.length === 0 && !error && <p className="text-[15px] font-semibold text-muted">No issues found.</p>}
      {rows && rows.length > 0 && (
        <ul className="flex flex-col gap-3">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-col gap-3 rounded-card border border-line bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-[17px] font-extrabold tracking-[-0.02em]">
                  {r.honoree}, {occasionLabel(r.occasion).toLowerCase()}
                </p>
                <p className="mt-1 text-[13px] font-semibold break-all text-muted">
                  {r.slug}, started {new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  {r.published ? ", published" : r.unlocked ? ", unlocked" : ""}
                </p>
              </div>
              <Button
                variant={r.unlocked ? "outline" : "blue"}
                size="md"
                disabled={busy === r.id || (r.unlocked && r.published)}
                onClick={() => toggle(r)}
              >
                {r.unlocked ? "Lock again" : "Unlock"}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
