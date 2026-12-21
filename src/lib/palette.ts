export const PAPER = {
  pink: "#FF7AC6",
  yellow: "#FFD84D",
  blue: "#7FA0FF",
  green: "#4FD9A0",
  peach: "#FFB38A",
  cream: "#FFF8EA",
} as const;

export type PaperColor = keyof typeof PAPER;

export const PAPER_COLORS = Object.keys(PAPER) as PaperColor[];

export function isPaperColor(value: string): value is PaperColor {
  return value in PAPER;
}

export const INK = "#0B1026";
export const ACCENT = "#3B5BFF";
export const ACCENT_SOFT = "#8FA4FF";
