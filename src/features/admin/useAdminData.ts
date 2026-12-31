"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "@/features/auth/session";
import { call } from "./call";

export function useAdminData<T>(path: string | null) {
  const session = useSession();
  const userId = session.status === "in" ? session.user.id : null;
  const [tick, setTick] = useState(0);
  const [state, setState] = useState<{ key: string; data: T } | null>(null);
  const [error, setError] = useState<{ key: string; message: string } | null>(null);
  const key = `${path}:${tick}`;

  useEffect(() => {
    if (!userId || !path) return;
    let alive = true;
    const k = `${path}:${tick}`;
    call(path)
      .then((data) => {
        if (!alive) return;
        setState({ key: k, data: data as T });
        setError(null);
      })
      .catch((e: Error) => alive && setError({ key: k, message: e.message }));
    return () => {
      alive = false;
    };
  }, [userId, path, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  const update = useCallback((fn: (d: T) => T) => setState((s) => (s ? { ...s, data: fn(s.data) } : s)), []);
  return {
    data: state?.data ?? null,
    stale: state !== null && state.key !== key,
    error: error?.key === key ? error.message : null,
    reload,
    update,
  };
}
