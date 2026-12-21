"use client";

import type { User } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { browserClient } from "@/lib/supabase/client";

export type Session = { status: "loading" } | { status: "out" } | { status: "in"; user: User };

const LOADING: Session = { status: "loading" };
const OUT: Session = { status: "out" };

let current: Session = LOADING;
let started = false;
const listeners = new Set<() => void>();

function set(next: Session) {
  current = next;
  for (const l of listeners) l();
}

function start() {
  if (started) return;
  started = true;
  const sb = browserClient();
  if (!sb) {
    set(OUT);
    return;
  }
  sb.auth.getSession().then(({ data }) => {
    set(data.session ? { status: "in", user: data.session.user } : OUT);
  });
  sb.auth.onAuthStateChange((_event, session) => {
    set(session ? { status: "in", user: session.user } : OUT);
  });
}

function subscribe(cb: () => void) {
  start();
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useSession(): Session {
  return useSyncExternalStore(subscribe, () => current, () => LOADING);
}

export function currentUserId() {
  return current.status === "in" ? current.user.id : null;
}

export async function signOut() {
  await browserClient()?.auth.signOut();
}
