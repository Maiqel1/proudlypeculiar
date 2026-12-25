"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { normalisePath, sourceFrom } from "@/lib/visits";

const KEY = "pp:src";
let lastPath = "";

function sessionSource() {
  try {
    const saved = sessionStorage.getItem(KEY);
    if (saved) return { source: saved, visit: false };
    const source = sourceFrom(new URLSearchParams(location.search).get("src"), document.referrer, location.host);
    sessionStorage.setItem(KEY, source);
    return { source, visit: true };
  } catch {
    return { source: sourceFrom(new URLSearchParams(location.search).get("src"), document.referrer, location.host), visit: true };
  }
}

export function VisitCounter() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname === lastPath) return;
    lastPath = pathname;
    const path = normalisePath(pathname);
    if (!path) return;
    const { source, visit } = sessionSource();
    const body = JSON.stringify({ path, source, visit });
    if (!navigator.sendBeacon?.("/api/hit", body)) void fetch("/api/hit", { method: "POST", body, keepalive: true }).catch(() => undefined);
  }, [pathname]);
  return null;
}
