"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "@/features/auth/session";
import { syncDrafts } from "@/features/auth/sync";
import { addPhotos, listPhotos, MEMORY_CAP, refKey, removePhoto, type PhotoItem, type PhotoRef } from "./store";

export function useMemoryBank() {
  const session = useSession();
  const ready = session.status !== "loading";
  const userId = session.status === "in" ? session.user.id : null;
  const [items, setItems] = useState<PhotoItem[] | null>(null);
  const [adding, setAdding] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    (async () => {
      if (userId) await syncDrafts(userId);
      const list = await listPhotos(Boolean(userId)).catch(() => []);
      if (alive) setItems(list);
    })();
    return () => {
      alive = false;
    };
  }, [ready, userId]);

  const add = useCallback(
    async (files: File[]): Promise<PhotoItem[]> => {
      if (files.length === 0) return [];
      setNotice(null);
      setAdding(files.length);
      try {
        const res = await addPhotos(files, userId, items?.length ?? 0);
        setItems((cur) => [...res.added, ...(cur ?? [])]);
        if (res.full) setNotice(`Your memory bank is full (${MEMORY_CAP} photos). Remove a few to add more.`);
        else if (res.failed) setNotice(res.failed === 1 ? "One photo couldn't be added." : `${res.failed} photos couldn't be added.`);
        return res.added;
      } finally {
        setAdding(0);
      }
    },
    [items?.length, userId],
  );

  const remove = useCallback(async (ref: PhotoRef) => {
    await removePhoto(ref);
    setItems((cur) => (cur ?? []).filter((i) => refKey(i.ref) !== refKey(ref)));
  }, []);

  return { items, add, remove, adding, notice, setNotice, userId, ready };
}
