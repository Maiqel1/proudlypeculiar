"use client";

import { useYear } from "@/lib/useYear";

export function YearNow({ fallback, board = false }: { fallback?: number; board?: boolean }) {
  const year = useYear(fallback ?? 0, board);
  return year ? <>{year}</> : null;
}
