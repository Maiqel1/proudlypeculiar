"use client";

import { del, get, keys, set } from "idb-keyval";
import { uploadLocalPhoto, type PhotoRef } from "@/features/photos/store";
import { extensionFor } from "@/lib/images";
import { uploadFile } from "@/lib/storage";
import { browserClient } from "@/lib/supabase/client";
import { isBlank, type BoardData } from "./model";

const draftKey = (year: number) => `board:draft:${year}`;

export type ArchivedBoard = { year: number; data: BoardData; thumbPath: string | null; local: boolean };

export async function loadLocalBoard(year: number) {
  return (await get<BoardData>(draftKey(year))) ?? null;
}

export async function saveLocalBoard(year: number, data: BoardData) {
  await set(draftKey(year), data);
}

export async function clearLocalBoard(year: number) {
  await del(draftKey(year));
}

export async function localBoardYears(): Promise<number[]> {
  const all = await keys();
  return all
    .map(String)
    .filter((k) => k.startsWith("board:draft:"))
    .map((k) => Number(k.slice("board:draft:".length)))
    .filter((n) => Number.isFinite(n));
}

export async function loadRemoteBoard(year: number): Promise<{ data: BoardData; thumbPath: string | null } | null> {
  const sb = browserClient();
  if (!sb) return null;
  const { data, error } = await sb.from("boards").select("data, thumb_path, updated_at").eq("year", year).maybeSingle();
  if (error || !data) return null;
  const board = data.data as BoardData;
  return { data: { ...board, updatedAt: board.updatedAt ?? (data.updated_at as string) }, thumbPath: (data.thumb_path as string) ?? null };
}

export async function loadBoard(year: number, signedIn: boolean): Promise<BoardData | null> {
  const [local, remote] = await Promise.all([loadLocalBoard(year), signedIn ? loadRemoteBoard(year) : Promise.resolve(null)]);
  if (local && remote) return pickNewer(local, remote.data);
  return local ?? remote?.data ?? null;
}

export function pickNewer(local: BoardData, remote: BoardData) {
  if (isBlank(local)) return remote;
  return local.updatedAt >= remote.updatedAt ? local : remote;
}

async function promoteLocalPhotos(data: BoardData, userId: string): Promise<BoardData> {
  const fills = { ...data.fills };
  const done = new Map<string, PhotoRef>();
  for (const [slot, fill] of Object.entries(fills)) {
    if (fill.photo.kind !== "local") continue;
    let remote = done.get(fill.photo.id);
    if (!remote) {
      const item = await uploadLocalPhoto(fill.photo.id, userId);
      if (!item) {
        delete fills[slot];
        continue;
      }
      remote = item.ref;
      done.set(fill.photo.id, remote);
    }
    fills[slot] = { ...fill, photo: remote };
  }
  return { ...data, fills };
}

export async function saveRemoteBoard(year: number, data: BoardData, userId: string): Promise<BoardData> {
  const sb = browserClient();
  if (!sb) return data;
  const promoted = await promoteLocalPhotos(data, userId);
  const { error } = await sb
    .from("boards")
    .upsert({ user_id: userId, year, template_id: promoted.templateId, data: promoted }, { onConflict: "user_id,year" });
  if (error) throw error;
  await saveLocalBoard(year, promoted);
  return promoted;
}

export async function saveThumbnail(year: number, userId: string, blob: Blob) {
  const sb = browserClient();
  if (!sb) return;
  const path = `${userId}/${year}.${extensionFor(blob)}`;
  await uploadFile("boards", path, blob, true);
  await sb.from("boards").update({ thumb_path: path }).eq("year", year);
}

export async function listArchive(signedIn: boolean): Promise<ArchivedBoard[]> {
  const byYear = new Map<number, ArchivedBoard>();
  const sb = browserClient();
  if (signedIn && sb) {
    const { data } = await sb.from("boards").select("year, data, thumb_path").order("year", { ascending: false });
    for (const r of data ?? []) {
      byYear.set(r.year as number, { year: r.year as number, data: r.data as BoardData, thumbPath: (r.thumb_path as string) ?? null, local: false });
    }
  }
  for (const year of await localBoardYears()) {
    const local = await loadLocalBoard(year);
    const existing = byYear.get(year);
    if (local && !isBlank(local) && (!existing || pickNewer(local, existing.data) === local)) {
      byYear.set(year, { year, data: local, thumbPath: null, local: !existing });
    }
  }
  return [...byYear.values()].sort((a, b) => b.year - a.year);
}

export async function dropPhotoFromBoard(year: number, data: BoardData, photoKey: string, userId: string | null): Promise<BoardData> {
  const fills = Object.fromEntries(Object.entries(data.fills).filter(([, f]) => `${f.photo.kind}:${f.photo.id}` !== photoKey));
  const next: BoardData = { ...data, fills, updatedAt: new Date().toISOString() };
  await saveLocalBoard(year, next);
  if (userId) await saveRemoteBoard(year, next, userId);
  return next;
}
