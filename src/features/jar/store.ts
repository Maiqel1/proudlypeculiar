"use client";

import { del, get, set, update } from "idb-keyval";
import { onSignInSync } from "@/features/auth/sync";
import { uid } from "@/lib/id";
import { isPaperColor, type PaperColor } from "@/lib/palette";
import { browserClient } from "@/lib/supabase/client";
import { DEFAULT_CATEGORIES, type Category, type JarNote } from "./model";

const LOCAL_NOTES = "jar:notes";
const LOCAL_CATS = "jar:categories";
const PENDING = "jar:pending";

export type PendingNote = { body: string; categoryId: string | null };

export async function stashPendingNote(note: PendingNote) {
  await set(PENDING, note);
}

export async function takePendingNote(): Promise<PendingNote | null> {
  const note = (await get<PendingNote>(PENDING)) ?? null;
  if (note) await del(PENDING);
  return note;
}

type LocalNote = Omit<JarNote, "local">;

type Row = { id: string; label: string; color: string; sort: number; hidden: boolean; user_id: string | null };

function fromRow(r: Row): Category {
  return {
    id: r.id,
    label: r.label,
    color: isPaperColor(r.color) ? r.color : "cream",
    custom: r.user_id !== null,
    hidden: r.hidden,
    sort: r.sort,
  };
}

async function localCategories(): Promise<Category[]> {
  return (await get<Category[]>(LOCAL_CATS)) ?? [];
}

async function localNotes(): Promise<LocalNote[]> {
  return (await get<LocalNote[]>(LOCAL_NOTES)) ?? [];
}

export async function listCategories(signedIn: boolean): Promise<Category[]> {
  const sb = browserClient();
  let remote: Category[] = DEFAULT_CATEGORIES;
  if (sb) {
    const { data } = await sb.from("note_categories").select("id, label, color, sort, hidden, user_id").order("sort").order("created_at");
    if (data?.length) remote = (data as Row[]).map(fromRow);
    if (!signedIn) remote = remote.filter((c) => !c.custom);
  }
  return [...remote, ...(await localCategories())];
}

export async function addCategory(label: string, color: PaperColor, userId: string | null): Promise<Category> {
  const sb = browserClient();
  if (userId && sb) {
    const { data, error } = await sb
      .from("note_categories")
      .insert({ user_id: userId, label, color, sort: 100 })
      .select("id, label, color, sort, hidden, user_id")
      .single();
    if (error) throw error;
    return fromRow(data as Row);
  }
  const cat: Category = { id: `local-${uid()}`, label, color, custom: true, hidden: false, sort: 100 };
  await update<Category[]>(LOCAL_CATS, (list) => [...(list ?? []), cat]);
  return cat;
}

export async function hideCategory(cat: Category) {
  if (cat.id.startsWith("local-")) {
    await update<Category[]>(LOCAL_CATS, (list) => (list ?? []).map((c) => (c.id === cat.id ? { ...c, hidden: true } : c)));
    return;
  }
  const sb = browserClient();
  if (!sb) return;
  const { error } = await sb.from("note_categories").update({ hidden: true }).eq("id", cat.id);
  if (error) throw error;
}

export async function listNotes(signedIn: boolean): Promise<JarNote[]> {
  const local = (await localNotes()).map((n) => ({ ...n, local: true }));
  const sb = browserClient();
  let remote: JarNote[] = [];
  if (signedIn && sb) {
    const { data, error } = await sb.from("notes").select("id, category_id, body, created_at").order("created_at", { ascending: false });
    if (error) throw error;
    remote = (data ?? []).map((r) => ({
      id: r.id as string,
      categoryId: r.category_id as string,
      body: r.body as string,
      createdAt: r.created_at as string,
      local: false,
    }));
  }
  return [...local, ...remote].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function addNote(body: string, categoryId: string, userId: string | null): Promise<JarNote> {
  const sb = browserClient();
  if (userId && sb && !categoryId.startsWith("local-")) {
    const { data, error } = await sb.from("notes").insert({ body, category_id: categoryId }).select("id, created_at").single();
    if (error) throw error;
    return { id: data.id as string, categoryId, body, createdAt: data.created_at as string, local: false };
  }
  const note: LocalNote = { id: uid(), categoryId, body, createdAt: new Date().toISOString() };
  await update<LocalNote[]>(LOCAL_NOTES, (list) => [note, ...(list ?? [])]);
  return { ...note, local: true };
}

export async function updateNote(note: JarNote, body: string, categoryId: string): Promise<JarNote> {
  if (note.local) {
    await update<LocalNote[]>(LOCAL_NOTES, (list) => (list ?? []).map((n) => (n.id === note.id ? { ...n, body, categoryId } : n)));
    return { ...note, body, categoryId };
  }
  const sb = browserClient();
  if (!sb) throw new Error("offline");
  const { error } = await sb.from("notes").update({ body, category_id: categoryId }).eq("id", note.id);
  if (error) throw error;
  return { ...note, body, categoryId };
}

export async function deleteNote(note: JarNote) {
  if (note.local) {
    await update<LocalNote[]>(LOCAL_NOTES, (list) => (list ?? []).filter((n) => n.id !== note.id));
    return;
  }
  const sb = browserClient();
  if (!sb) return;
  const { error } = await sb.from("notes").delete().eq("id", note.id);
  if (error) throw error;
}

async function syncJar(userId: string) {
  const sb = browserClient();
  if (!sb) return;
  const cats = await localCategories();
  const moved = new Map<string, string>();
  for (const c of cats) {
    if (c.hidden) continue;
    try {
      const made = await addCategory(c.label, c.color, userId);
      moved.set(c.id, made.id);
    } catch {
      moved.set(c.id, DEFAULT_CATEGORIES[0].id);
    }
  }
  await set(LOCAL_CATS, []);
  const notes = await localNotes();
  const left: LocalNote[] = [];
  for (const n of notes) {
    const categoryId = moved.get(n.categoryId) ?? (n.categoryId.startsWith("local-") ? DEFAULT_CATEGORIES[0].id : n.categoryId);
    const { error } = await sb.from("notes").insert({ body: n.body, category_id: categoryId, created_at: n.createdAt });
    if (error) left.push({ ...n, categoryId });
  }
  await set(LOCAL_NOTES, left);
}

onSignInSync(syncJar);

export async function loadReminder(userId: string): Promise<boolean> {
  const sb = browserClient();
  if (!sb) return false;
  const { data } = await sb.from("profiles").select("reminder_email").eq("id", userId).maybeSingle();
  return Boolean(data?.reminder_email);
}

export async function saveReminder(userId: string, on: boolean) {
  const sb = browserClient();
  if (!sb) return;
  const { error } = await sb.from("profiles").update({ reminder_email: on }).eq("id", userId);
  if (error) throw error;
}
