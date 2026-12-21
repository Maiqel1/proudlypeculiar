"use client";

import { del, get, set, update } from "idb-keyval";
import { useEffect, useState } from "react";
import { uid } from "@/lib/id";
import { extensionFor, prepareImage } from "@/lib/images";
import { downloadFile, removeFiles, signedUrls, uploadFile } from "@/lib/storage";
import { browserClient } from "@/lib/supabase/client";

export type PhotoRef = { kind: "local"; id: string } | { kind: "remote"; id: string; path: string };
export type PhotoItem = { ref: PhotoRef; width: number; height: number; createdAt: string };

type LocalPhoto = { blob: Blob; width: number; height: number; createdAt: string };

export const MEMORY_CAP = 100;
const LOCAL_INDEX = "photos:local";
const localKey = (id: string) => `photo:${id}`;

export function refKey(ref: PhotoRef) {
  return `${ref.kind}:${ref.id}`;
}

async function localIds(): Promise<string[]> {
  return (await get<string[]>(LOCAL_INDEX)) ?? [];
}

export async function listLocal(): Promise<PhotoItem[]> {
  const ids = await localIds();
  const rows = await Promise.all(ids.map(async (id) => [id, await get<LocalPhoto>(localKey(id))] as const));
  return rows
    .filter((r): r is readonly [string, LocalPhoto] => Boolean(r[1]))
    .map(([id, p]) => ({ ref: { kind: "local" as const, id }, width: p.width, height: p.height, createdAt: p.createdAt }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listRemote(): Promise<PhotoItem[]> {
  const sb = browserClient();
  if (!sb) return [];
  const { data, error } = await sb.from("photos").select("id, path, width, height, created_at").order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r) => ({
    ref: { kind: "remote" as const, id: r.id as string, path: r.path as string },
    width: r.width as number,
    height: r.height as number,
    createdAt: r.created_at as string,
  }));
}

export async function listPhotos(signedIn: boolean): Promise<PhotoItem[]> {
  const [local, remote] = await Promise.all([listLocal(), signedIn ? listRemote() : Promise.resolve([])]);
  return [...local, ...remote];
}

async function saveRemote(userId: string, blob: Blob, width: number, height: number): Promise<PhotoItem> {
  const sb = browserClient();
  if (!sb) throw new Error("not configured");
  const path = `${userId}/${uid()}.${extensionFor(blob)}`;
  await uploadFile("memories", path, blob);
  const { data, error } = await sb.from("photos").insert({ path, width, height }).select("id, created_at").single();
  if (error) {
    await removeFiles("memories", [path]).catch(() => undefined);
    throw error;
  }
  return { ref: { kind: "remote", id: data.id as string, path }, width, height, createdAt: data.created_at as string };
}

async function saveLocal(blob: Blob, width: number, height: number): Promise<PhotoItem> {
  const id = uid();
  const createdAt = new Date().toISOString();
  await set(localKey(id), { blob, width, height, createdAt } satisfies LocalPhoto);
  await update<string[]>(LOCAL_INDEX, (ids) => [id, ...(ids ?? [])]);
  return { ref: { kind: "local", id }, width, height, createdAt };
}

export type AddResult = { added: PhotoItem[]; failed: number; full: boolean };

export async function addPhotos(files: File[], userId: string | null, currentCount: number): Promise<AddResult> {
  const added: PhotoItem[] = [];
  let failed = 0;
  let full = false;
  for (const file of files) {
    if (currentCount + added.length >= MEMORY_CAP) {
      full = true;
      break;
    }
    try {
      const p = await prepareImage(file);
      added.push(userId ? await saveRemote(userId, p.blob, p.width, p.height) : await saveLocal(p.blob, p.width, p.height));
    } catch (e) {
      if (e && typeof e === "object" && "code" in e && (e as { code?: string }).code === "P0001") {
        full = true;
        break;
      }
      failed++;
    }
  }
  return { added, failed, full };
}

export async function uploadLocalPhoto(localId: string, userId: string): Promise<PhotoItem | null> {
  const p = await get<LocalPhoto>(localKey(localId));
  if (!p) return null;
  const item = await saveRemote(userId, p.blob, p.width, p.height);
  await del(localKey(localId));
  await update<string[]>(LOCAL_INDEX, (ids) => (ids ?? []).filter((i) => i !== localId));
  forgetUrl({ kind: "local", id: localId });
  return item;
}

export async function removePhoto(ref: PhotoRef) {
  if (ref.kind === "local") {
    await del(localKey(ref.id));
    await update<string[]>(LOCAL_INDEX, (ids) => (ids ?? []).filter((i) => i !== ref.id));
    forgetUrl(ref);
    return;
  }
  const sb = browserClient();
  if (!sb) return;
  const { error } = await sb.from("photos").delete().eq("id", ref.id);
  if (error) throw error;
  await removeFiles("memories", [ref.path]).catch(() => undefined);
}

const objectUrls = new Map<string, string>();

function forgetUrl(ref: PhotoRef) {
  const k = refKey(ref);
  const u = objectUrls.get(k);
  if (u) URL.revokeObjectURL(u);
  objectUrls.delete(k);
}

export async function photoUrls(refs: PhotoRef[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const remote: PhotoRef[] = [];
  for (const ref of refs) {
    if (ref.kind === "remote") {
      remote.push(ref);
      continue;
    }
    const k = refKey(ref);
    let u = objectUrls.get(k);
    if (!u) {
      const p = await get<LocalPhoto>(localKey(ref.id));
      if (!p) continue;
      u = URL.createObjectURL(p.blob);
      objectUrls.set(k, u);
    }
    out[k] = u;
  }
  if (remote.length) {
    const paths = remote.map((r) => (r.kind === "remote" ? r.path : ""));
    const signed = await signedUrls("memories", paths);
    for (const r of remote) if (r.kind === "remote" && signed[r.path]) out[refKey(r)] = signed[r.path];
  }
  return out;
}

export async function photoBlob(ref: PhotoRef): Promise<Blob | null> {
  if (ref.kind === "local") return (await get<LocalPhoto>(localKey(ref.id)))?.blob ?? null;
  return downloadFile("memories", ref.path);
}

export function usePhotoUrls(refs: PhotoRef[]) {
  const key = JSON.stringify([...refs].sort((a, b) => refKey(a).localeCompare(refKey(b))));
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    const parsed = JSON.parse(key) as PhotoRef[];
    if (parsed.length === 0) return;
    let alive = true;
    photoUrls(parsed)
      .then((u) => {
        if (alive) setUrls((prev) => ({ ...prev, ...u }));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [key]);
  return urls;
}
