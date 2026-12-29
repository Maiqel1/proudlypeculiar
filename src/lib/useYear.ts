"use client";

import { useSyncExternalStore } from "react";
import { boardYearFor } from "./launch";

function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(id);
}

const calendarYear = () => new Date().getFullYear();
const boardYear = () => boardYearFor(Date.now());

export function useYear(fallback: number, board = false) {
  return useSyncExternalStore(subscribe, board ? boardYear : calendarYear, () => fallback);
}
