"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useSession } from "@/features/auth/session";
import { call } from "./call";

const KEY = "pp-admin";
const known = new Map<string, boolean>();
const asking = new Set<string>();
const listeners = new Set<() => void>();

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function read(userId: string) {
  if (known.has(userId)) return known.get(userId) ?? false;
  const saved = sessionStorage.getItem(KEY);
  if (saved === `${userId}:1`) return true;
  if (saved === `${userId}:0`) return false;
  return null;
}

export function useIsAdmin() {
  const session = useSession();
  const userId = session.status === "in" ? session.user.id : null;
  const admin = useSyncExternalStore(subscribe, () => (userId ? read(userId) === true : false), () => false);

  useEffect(() => {
    if (!userId || read(userId) !== null || asking.has(userId)) return;
    asking.add(userId);
    call("/api/admin/me")
      .then((body) => {
        const yes = body.admin === true;
        known.set(userId, yes);
        sessionStorage.setItem(KEY, `${userId}:${yes ? 1 : 0}`);
        listeners.forEach((fn) => fn());
      })
      .catch(() => {})
      .finally(() => asking.delete(userId));
  }, [userId]);

  return admin;
}
