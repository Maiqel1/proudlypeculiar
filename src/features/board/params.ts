"use client";

import { useSearchParams } from "next/navigation";

export const FIRST_YEAR = 2020;

export function useYearParam(current: number) {
  const raw = Number(useSearchParams().get("year"));
  return Number.isInteger(raw) && raw >= FIRST_YEAR && raw <= current ? raw : current;
}

export function boardHref(path: string, year: number, current: number) {
  return year === current ? path : `${path}?year=${year}`;
}
