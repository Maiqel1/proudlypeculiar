import { PAPER, type PaperColor } from "@/lib/palette";

export type Category = {
  id: string;
  label: string;
  color: PaperColor;
  custom: boolean;
  hidden: boolean;
  sort: number;
};

export type JarNote = {
  id: string;
  categoryId: string;
  body: string;
  createdAt: string;
  local: boolean;
};

export const CUSTOM_CAP = 6;
export const NOTE_MAX = 600;
export const LABEL_MAX = 40;

export const DEFAULT_CATEGORIES: Category[] = [
  { id: "00000000-0000-4000-8000-000000000001", label: "God showing up", color: "green", custom: false, hidden: false, sort: 1 },
  { id: "00000000-0000-4000-8000-000000000002", label: "God using people", color: "pink", custom: false, hidden: false, sort: 2 },
  { id: "00000000-0000-4000-8000-000000000003", label: "My own plans coming through", color: "yellow", custom: false, hidden: false, sort: 3 },
];

const PLACEHOLDERS: Record<string, string> = {
  "00000000-0000-4000-8000-000000000001": "Got prophetic confirmation to establish my community",
  "00000000-0000-4000-8000-000000000002": "My friend helped me build my website",
  "00000000-0000-4000-8000-000000000003": "Finally marked my passport fully sponsored!",
};

export function notePlaceholder(categoryId: string | undefined) {
  return (categoryId && PLACEHOLDERS[categoryId]) || "the bus came early...";
}

export const COLOR_NAMES: Record<PaperColor, string> = {
  pink: "Pink",
  yellow: "Yellow",
  blue: "Blue",
  green: "Green",
  peach: "Peach",
  cream: "Cream",
};

export function categoryColor(categories: Category[], id: string) {
  return PAPER[categories.find((c) => c.id === id)?.color ?? "cream"];
}

export function noteDate(iso: string, withYear = false) {
  const d = new Date(iso);
  return d
    .toLocaleDateString("en-GB", withYear ? { day: "numeric", month: "short", year: "numeric" } : { day: "numeric", month: "short" })
    .toUpperCase();
}

export function noteYear(iso: string) {
  return new Date(iso).getFullYear();
}

export function daysSince(iso: string, now = Date.now()) {
  return Math.floor((now - new Date(iso).getTime()) / 86_400_000);
}
