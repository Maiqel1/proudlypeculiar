"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "@/features/auth/session";
import { syncDrafts } from "@/features/auth/sync";
import type { PaperColor } from "@/lib/palette";
import { DEFAULT_CATEGORIES, type Category, type JarNote } from "./model";
import { addCategory, addNote, deleteNote, hideCategory, listCategories, listNotes, updateNote } from "./store";

export function useJar() {
  const session = useSession();
  const ready = session.status !== "loading";
  const userId = session.status === "in" ? session.user.id : null;
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [notes, setNotes] = useState<JarNote[] | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    (async () => {
      if (userId) await syncDrafts(userId);
      const [cats, list] = await Promise.all([
        listCategories(Boolean(userId)).catch(() => DEFAULT_CATEGORIES),
        listNotes(Boolean(userId)).catch(() => []),
      ]);
      if (!alive) return;
      setCategories(cats);
      setNotes(list);
      setLoadedFor(userId);
    })();
    return () => {
      alive = false;
    };
  }, [ready, userId]);

  const write = useCallback(
    async (body: string, categoryId: string, before?: (note: JarNote) => void) => {
      const note = await addNote(body, categoryId, userId);
      before?.(note);
      setNotes((cur) => [note, ...(cur ?? [])]);
      return note;
    },
    [userId],
  );

  const edit = useCallback(async (note: JarNote, body: string, categoryId: string) => {
    const next = await updateNote(note, body, categoryId);
    setNotes((cur) => (cur ?? []).map((n) => (n.id === note.id ? next : n)));
    return next;
  }, []);

  const remove = useCallback(async (note: JarNote) => {
    await deleteNote(note);
    setNotes((cur) => (cur ?? []).filter((n) => n.id !== note.id));
  }, []);

  const newCategory = useCallback(
    async (label: string, color: PaperColor) => {
      const cat = await addCategory(label, color, userId);
      setCategories((cur) => [...cur, cat]);
      return cat;
    },
    [userId],
  );

  const retireCategory = useCallback(async (cat: Category) => {
    await hideCategory(cat);
    setCategories((cur) => cur.map((c) => (c.id === cat.id ? { ...c, hidden: true } : c)));
  }, []);

  return { categories, notes, write, edit, remove, newCategory, retireCategory, userId, ready, synced: ready && loadedFor === userId };
}
