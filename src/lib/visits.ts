const PAGES = new Set([
  "/",
  "/board",
  "/board/edit",
  "/board/export",
  "/board/archive",
  "/jar",
  "/jar/write",
  "/jar/archive",
  "/dates",
  "/dates/log",
  "/cover-story",
  "/cover-story/sample",
  "/cover-story/new",
  "/privacy",
  "/terms",
]);

const SKIP = ["/admin", "/auth", "/api"];

export function normalisePath(raw: string): string | null {
  const path = (raw.split(/[?#]/)[0] || "/").replace(/\/+$/, "") || "/";
  if (SKIP.some((p) => path === p || path.startsWith(`${p}/`))) return null;
  if (PAGES.has(path)) return path;
  if (/^\/cover-story\/i\/[^/]+$/.test(path)) return "/cover-story/i/…";
  if (/^\/cover-story\/[^/]+\/read$/.test(path)) return "/cover-story/…/read";
  if (/^\/cover-story\/[^/]+$/.test(path)) return "/cover-story/…";
  return "other";
}

const ALIASES: Record<string, string> = {
  ig: "instagram",
  insta: "instagram",
  wa: "whatsapp",
  fb: "facebook",
  tt: "tiktok",
  tw: "x",
  twitter: "x",
};

const HOSTS: [RegExp, string][] = [
  [/(^|\.)instagram\.com$|^com\.instagram\.android$/, "instagram"],
  [/(^|\.)(facebook\.com|fb\.com|messenger\.com)$|^com\.facebook\./, "facebook"],
  [/(^|\.)(whatsapp\.com|wa\.me)$|^com\.whatsapp$/, "whatsapp"],
  [/(^|\.)google\.[a-z.]+$|^com\.google\.android\.googlequicksearchbox$/, "google"],
  [/^com\.google\.android\.gm$/, "gmail"],
  [/(^|\.)(t\.co|x\.com|twitter\.com)$/, "x"],
  [/(^|\.)tiktok\.com$/, "tiktok"],
  [/(^|\.)bing\.com$/, "bing"],
  [/(^|\.)linkedin\.com$|^lnkd\.in$/, "linkedin"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"],
];

export function cleanSource(raw: string): string {
  const s = raw.toLowerCase().replace(/[^a-z0-9.-]/g, "").slice(0, 40);
  return s || "other";
}

export function sourceFrom(param: string | null, referrer: string, ownHost: string): string {
  const tag = (param ?? "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 20);
  if (tag) return ALIASES[tag] ?? tag;
  if (!referrer) return "direct";
  let host: string;
  try {
    host = new URL(referrer).hostname.toLowerCase().replace(/^(www|m|l|lm)\./, "");
  } catch {
    return "other";
  }
  if (!host || host === ownHost.replace(/^www\./, "").split(":")[0] || host.endsWith(".vercel.app") || host === "proudlypeculiar.org") return "direct";
  for (const [re, name] of HOSTS) if (re.test(host)) return name;
  return cleanSource(host);
}
