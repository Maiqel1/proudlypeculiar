"use client";

import { get, set, update } from "idb-keyval";
import { onSignInSync } from "@/features/auth/sync";
import { uid } from "@/lib/id";
import { extensionFor, prepareImage } from "@/lib/images";
import { removeFiles, uploadFile } from "@/lib/storage";
import { browserClient } from "@/lib/supabase/client";
import { DATE_CATEGORY_IDS, STARTER_IDEAS, type DateCategory, type DateIdea, type DateLog } from "./model";

const LOCAL = "dates:local";

type Row = {
  id: string;
  idea_id: string | null;
  idea_text: string;
  category: string;
  accepted_at: string;
  logged_at: string | null;
  body: string | null;
  rating: number | null;
  photo_paths: string[];
};

const isCategory = (c: string): c is DateCategory => (DATE_CATEGORY_IDS as string[]).includes(c);

function fromRow(r: Row): DateLog {
  return {
    id: r.id,
    ideaId: r.idea_id,
    idea: r.idea_text,
    category: isCategory(r.category) ? r.category : "indoor",
    acceptedAt: r.accepted_at,
    loggedAt: r.logged_at,
    body: r.body,
    rating: r.rating,
    photos: r.photo_paths ?? [],
    local: false,
  };
}

const COLS = "id, idea_id, idea_text, category, accepted_at, logged_at, body, rating, photo_paths";

type IdeaRow = { id: string; category: string; idea: string; tip: string | null; user_id: string | null };

const IDEA_COLS = "id, category, idea, tip, user_id";

function ideaFromRow(r: IdeaRow): DateIdea {
  return { id: r.id, category: r.category as DateCategory, idea: r.idea, tip: r.tip ?? null, own: r.user_id !== null };
}

export async function listIdeas(): Promise<DateIdea[]> {
  const sb = browserClient();
  if (!sb) return STARTER_IDEAS;
  const { data } = await sb.from("date_ideas").select(IDEA_COLS).order("created_at");
  const rows = ((data ?? []) as IdeaRow[]).filter((r) => isCategory(r.category)).map(ideaFromRow);
  const shared = rows.filter((r) => !r.own);
  return [...(shared.length ? shared : STARTER_IDEAS), ...rows.filter((r) => r.own)];
}

export async function addIdea(input: { category: DateCategory; idea: string; tip: string }): Promise<DateIdea> {
  const sb = browserClient();
  if (!sb) throw new Error("not configured");
  const { data, error } = await sb
    .from("date_ideas")
    .insert({ category: input.category, idea: input.idea, tip: input.tip || null })
    .select(IDEA_COLS)
    .single();
  if (error) throw error;
  return ideaFromRow(data as IdeaRow);
}

export async function removeIdea(idea: DateIdea) {
  const sb = browserClient();
  if (!sb || !idea.id) return;
  const { error } = await sb.from("date_ideas").delete().eq("id", idea.id);
  if (error) throw error;
}

async function localLogs(): Promise<DateLog[]> {
  return (await get<DateLog[]>(LOCAL)) ?? [];
}

export async function listDates(signedIn: boolean): Promise<DateLog[]> {
  const local = await localLogs();
  const sb = browserClient();
  let remote: DateLog[] = [];
  if (signedIn && sb) {
    const { data, error } = await sb.from("date_logs").select(COLS).order("accepted_at", { ascending: false });
    if (error) throw error;
    remote = ((data ?? []) as Row[]).map(fromRow);
  }
  return [...local, ...remote].sort((a, b) => b.acceptedAt.localeCompare(a.acceptedAt));
}

export async function acceptIdea(idea: DateIdea, userId: string | null): Promise<DateLog> {
  const sb = browserClient();
  if (userId && sb) {
    const { data, error } = await sb
      .from("date_logs")
      .insert({ idea_id: idea.id, idea_text: idea.idea, category: idea.category })
      .select(COLS)
      .single();
    if (error) throw error;
    return fromRow(data as Row);
  }
  const log: DateLog = {
    id: uid(),
    ideaId: idea.id,
    idea: idea.idea,
    category: idea.category,
    acceptedAt: new Date().toISOString(),
    loggedAt: null,
    body: null,
    rating: null,
    photos: [],
    local: true,
  };
  await update<DateLog[]>(LOCAL, (list) => [log, ...(list ?? [])]);
  return log;
}

export type LogInput = { body: string; rating: number | null; keep: string[]; files: File[] };

export async function saveLog(log: DateLog, input: LogInput, userId: string): Promise<DateLog> {
  const sb = browserClient();
  if (!sb) throw new Error("not configured");
  const added: string[] = [];
  for (const file of input.files.slice(0, Math.max(0, 2 - input.keep.length))) {
    const p = await prepareImage(file, 1600, 0.82);
    const path = `${userId}/${log.id}-${uid().slice(0, 8)}.${extensionFor(p.blob)}`;
    await uploadFile("dates", path, p.blob);
    added.push(path);
  }
  const photos = [...input.keep, ...added];
  const dropped = log.photos.filter((p) => !photos.includes(p));
  const { data, error } = await sb
    .from("date_logs")
    .update({ body: input.body || null, rating: input.rating, photo_paths: photos, logged_at: log.loggedAt ?? new Date().toISOString() })
    .eq("id", log.id)
    .select(COLS)
    .single();
  if (error) {
    await removeFiles("dates", added).catch(() => undefined);
    throw error;
  }
  if (dropped.length) await removeFiles("dates", dropped).catch(() => undefined);
  return fromRow(data as Row);
}

export async function removeDate(log: DateLog) {
  if (log.local) {
    await update<DateLog[]>(LOCAL, (list) => (list ?? []).filter((l) => l.id !== log.id));
    return;
  }
  const sb = browserClient();
  if (!sb) return;
  const { error } = await sb.from("date_logs").delete().eq("id", log.id);
  if (error) throw error;
  if (log.photos.length) await removeFiles("dates", log.photos).catch(() => undefined);
}

async function syncDates() {
  const sb = browserClient();
  if (!sb) return;
  const left: DateLog[] = [];
  for (const l of await localLogs()) {
    const { error } = await sb
      .from("date_logs")
      .insert({ idea_id: l.ideaId, idea_text: l.idea, category: l.category, accepted_at: l.acceptedAt });
    if (error) left.push(l);
  }
  await set(LOCAL, left);
}

onSignInSync(syncDates);
