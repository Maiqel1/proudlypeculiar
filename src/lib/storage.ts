import { browserClient } from "./supabase/client";

export type Bucket = "memories" | "boards" | "dates" | "cover-story";

function sb() {
  const c = browserClient();
  if (!c) throw new Error("storage not configured");
  return c;
}

export async function uploadFile(bucket: Bucket, path: string, blob: Blob, upsert = false) {
  const { error } = await sb().storage.from(bucket).upload(path, blob, { contentType: blob.type, upsert, cacheControl: "31536000" });
  if (error) throw error;
}

export async function removeFiles(bucket: Bucket, paths: string[]) {
  if (paths.length === 0) return;
  const { error } = await sb().storage.from(bucket).remove(paths);
  if (error) throw error;
}

const urlCache = new Map<string, { url: string; until: number }>();
const TTL = 60 * 60;

export async function signedUrls(bucket: Bucket, paths: string[]): Promise<Record<string, string>> {
  const now = Date.now();
  const out: Record<string, string> = {};
  const missing: string[] = [];
  for (const p of paths) {
    const hit = urlCache.get(`${bucket}/${p}`);
    if (hit && hit.until > now) out[p] = hit.url;
    else missing.push(p);
  }
  if (missing.length) {
    const { data, error } = await sb().storage.from(bucket).createSignedUrls(missing, TTL);
    if (error) throw error;
    for (const row of data ?? []) {
      if (row.signedUrl && row.path) {
        out[row.path] = row.signedUrl;
        urlCache.set(`${bucket}/${row.path}`, { url: row.signedUrl, until: now + (TTL - 120) * 1000 });
      }
    }
  }
  return out;
}

export async function downloadFile(bucket: Bucket, path: string): Promise<Blob> {
  const { data, error } = await sb().storage.from(bucket).download(path);
  if (error || !data) throw error ?? new Error("download failed");
  return data;
}
