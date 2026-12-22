"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "@/features/auth/session";
import { syncDrafts } from "@/features/auth/sync";
import type { PhotoRef } from "@/features/photos/store";
import { emptyBoard, type BoardData } from "./model";
import { loadBoard, saveLocalBoard, saveRemoteBoard } from "./store";
import { TEMPLATES } from "./templates";

function adoptRefs(current: BoardData, sent: BoardData, saved: BoardData): BoardData {
  const moved = new Map<string, PhotoRef>();
  for (const [slot, f] of Object.entries(sent.fills)) {
    const to = saved.fills[slot]?.photo;
    if (f.photo.kind === "local" && to?.kind === "remote") moved.set(f.photo.id, to);
  }
  if (moved.size === 0) return current;
  const fills = { ...current.fills };
  for (const [slot, f] of Object.entries(fills)) {
    const to = f.photo.kind === "local" ? moved.get(f.photo.id) : undefined;
    if (to) fills[slot] = { ...f, photo: to };
  }
  return { ...current, fills };
}

export function useBoard(year: number, fallbackTemplate = TEMPLATES[0].id) {
  const session = useSession();
  const ready = session.status !== "loading";
  const userId = session.status === "in" ? session.user.id : null;
  const [board, setBoard] = useState<BoardData | null>(null);
  const [saving, setSaving] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const latest = useRef<BoardData | null>(null);
  const localTimer = useRef<number | undefined>(undefined);
  const remoteTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    (async () => {
      if (userId) await syncDrafts(userId);
      const b = (await loadBoard(year, Boolean(userId)).catch(() => null)) ?? emptyBoard(fallbackTemplate, year);
      if (!alive) return;
      latest.current = b;
      setBoard(b);
    })();
    return () => {
      alive = false;
    };
  }, [ready, userId, year, fallbackTemplate]);

  const pushRemote = useCallback(async () => {
    const sent = latest.current;
    if (!sent || !userId) return;
    setSaving("saving");
    try {
      const saved = await saveRemoteBoard(year, sent, userId);
      setBoard((cur) => {
        if (!cur) return cur;
        const next = adoptRefs(cur, sent, saved);
        latest.current = next;
        return next;
      });
      setSaving("saved");
    } catch {
      setSaving("error");
    }
  }, [userId, year]);

  const flush = useCallback(async () => {
    window.clearTimeout(localTimer.current);
    const b = latest.current;
    if (!b) return;
    await saveLocalBoard(year, b);
    if (userId && remoteTimer.current !== undefined) {
      window.clearTimeout(remoteTimer.current);
      remoteTimer.current = undefined;
      await pushRemote();
    }
  }, [pushRemote, userId, year]);

  const update = useCallback(
    (fn: (b: BoardData) => BoardData) => {
      setBoard((cur) => {
        if (!cur) return cur;
        const next = { ...fn(cur), updatedAt: new Date().toISOString() };
        latest.current = next;
        return next;
      });
      window.clearTimeout(localTimer.current);
      localTimer.current = window.setTimeout(() => {
        if (latest.current) void saveLocalBoard(year, latest.current);
      }, 350);
      if (userId) {
        window.clearTimeout(remoteTimer.current);
        remoteTimer.current = window.setTimeout(() => {
          remoteTimer.current = undefined;
          void pushRemote();
        }, 2500);
      }
    },
    [pushRemote, userId, year],
  );

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden" && latest.current) void saveLocalBoard(year, latest.current);
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.clearTimeout(localTimer.current);
      if (latest.current) void saveLocalBoard(year, latest.current);
    };
  }, [year]);

  const get = useCallback(() => latest.current, []);

  return { board, get, update, flush, saving, userId, ready };
}
