export const CANVAS_W = 1080;
export const CANVAS_H = 1920;

export type Rect = { x: number; y: number; w: number; h: number };

export type Slot = Rect & {
  id: string;
  shape: "rect" | "circle";
  rotate?: number;
  frame?: number;
};

export type Template = {
  id: string;
  name: string;
  blurb: string;
  credit?: string;
  background: string;
  slots: Slot[];
  title: Rect & { size: number; align: "left" | "center" };
  quote: { cx: number; cy: number; r: number };
};

function gridRect(area: string, cols: number, rows: number, pad: number, gap: number): Rect {
  const [r1, c1, r2, c2] = area.split("/").map((s) => Number(s.trim()));
  const cw = (CANVAS_W - pad * 2 - gap * (cols - 1)) / cols;
  const ch = (CANVAS_H - pad * 2 - gap * (rows - 1)) / rows;
  return {
    x: pad + (c1 - 1) * (cw + gap),
    y: pad + (r1 - 1) * (ch + gap),
    w: (c2 - c1) * cw + (c2 - c1 - 1) * gap,
    h: (r2 - r1) * ch + (r2 - r1 - 1) * gap,
  };
}

const CLASSIC_AREAS = [
  "1 / 1 / 3 / 3",
  "1 / 3 / 2 / 5",
  "2 / 3 / 4 / 5",
  "3 / 1 / 5 / 2",
  "3 / 2 / 5 / 3",
  "4 / 3 / 6 / 4",
  "4 / 4 / 6 / 5",
  "5 / 1 / 7 / 3",
  "6 / 3 / 8 / 5",
  "7 / 1 / 8 / 2",
  "7 / 2 / 8 / 3",
  "8 / 3 / 9 / 5",
];

const classic: Template = {
  id: "classic",
  name: "The Classic Mini",
  blurb: "12 bigger photos, a quote circle, your title.",
  credit: "layout by @Kemilois",
  background: "#FFFFFF",
  slots: CLASSIC_AREAS.map((a, i) => ({ id: `s${i + 1}`, shape: "rect" as const, ...gridRect(a, 4, 8, 20, 12) })),
  title: { ...gridRect("8 / 1 / 9 / 3", 4, 8, 20, 12), size: 80, align: "left" },
  quote: { cx: 540, cy: 979, r: 240 },
};

const CLASSIC_21_AREAS = [
  "1 / 1 / 2 / 3",
  "1 / 3 / 2 / 4",
  "1 / 4 / 3 / 5",
  "2 / 1 / 3 / 2",
  "2 / 2 / 3 / 3",
  "2 / 3 / 3 / 4",
  "3 / 1 / 5 / 2",
  "3 / 2 / 4 / 3",
  "3 / 3 / 4 / 4",
  "3 / 4 / 4 / 5",
  "4 / 4 / 5 / 5",
  "5 / 1 / 6 / 2",
  "5 / 4 / 6 / 5",
  "6 / 1 / 7 / 2",
  "6 / 2 / 7 / 3",
  "6 / 3 / 7 / 4",
  "6 / 4 / 8 / 5",
  "7 / 1 / 8 / 2",
  "7 / 2 / 8 / 4",
  "8 / 3 / 9 / 4",
  "8 / 4 / 9 / 5",
];

const CLASSIC_21_HOLE = gridRect("4 / 2 / 6 / 4", 4, 8, 20, 12);

const classic21: Template = {
  id: "classic-21",
  name: "The Classic",
  blurb: "21 photos, a quote circle, your title.",
  credit: "layout by @Kemilois",
  background: "#FFFFFF",
  slots: CLASSIC_21_AREAS.map((a, i) => ({ id: `s${i + 1}`, shape: "rect" as const, ...gridRect(a, 4, 8, 20, 12) })),
  title: { ...gridRect("8 / 1 / 9 / 3", 4, 8, 20, 12), size: 80, align: "left" },
  quote: {
    cx: CLASSIC_21_HOLE.x + CLASSIC_21_HOLE.w / 2,
    cy: CLASSIC_21_HOLE.y + CLASSIC_21_HOLE.h / 2,
    r: Math.min(CLASSIC_21_HOLE.w, CLASSIC_21_HOLE.h) / 2 - 4,
  },
};

const DOTS_PAD = 36;
const DOTS_GAP = 24;
const DOTS_CELL = (CANVAS_W - DOTS_PAD * 2 - DOTS_GAP * 2) / 3;

function circlesSlots(): Slot[] {
  const slots: Slot[] = [];
  const pad = DOTS_PAD;
  const gap = DOTS_GAP;
  const cols = 3;
  const cell = DOTS_CELL;
  let n = 1;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < cols; c++) {
      if (r === 2 && c === 1) continue;
      slots.push({
        id: `s${n++}`,
        shape: (r + c) % 2 === 0 ? "circle" : "rect",
        x: pad + c * (cell + gap),
        y: pad + r * (cell + gap),
        w: cell,
        h: cell,
      });
    }
  }
  return slots;
}

const circles: Template = {
  id: "circles",
  name: "Dots & Squares",
  blurb: "14 photos in a checkerboard of circles and squares.",
  background: "#FFFFFF",
  slots: circlesSlots(),
  title: { x: DOTS_PAD, y: DOTS_PAD + 5 * DOTS_CELL + 4 * DOTS_GAP + 20, w: CANVAS_W - DOTS_PAD * 2, h: 140, size: 112, align: "center" },
  quote: { cx: CANVAS_W / 2, cy: DOTS_PAD + 2 * (DOTS_CELL + DOTS_GAP) + DOTS_CELL / 2, r: DOTS_CELL / 2 },
};

const scatter: Template = {
  id: "scatter",
  name: "Scattered Prints",
  blurb: "8 prints tossed on the table, tape and all.",
  background: "#F6F7FB",
  slots: [
    { id: "s1", shape: "rect", x: 70, y: 260, w: 470, h: 520, rotate: -7, frame: 22 },
    { id: "s2", shape: "rect", x: 560, y: 200, w: 450, h: 450, rotate: 6, frame: 22 },
    { id: "s3", shape: "rect", x: 600, y: 700, w: 420, h: 500, rotate: -4, frame: 22 },
    { id: "s4", shape: "rect", x: 60, y: 830, w: 420, h: 420, rotate: 5, frame: 22 },
    { id: "s5", shape: "rect", x: 90, y: 1290, w: 380, h: 300, rotate: -3, frame: 22 },
    { id: "s6", shape: "rect", x: 520, y: 1260, w: 460, h: 360, rotate: 4, frame: 22 },
    { id: "s7", shape: "circle", x: 780, y: 40, w: 250, h: 250 },
    { id: "s8", shape: "circle", x: 40, y: 1610, w: 260, h: 260 },
  ],
  title: { x: 60, y: 40, w: 700, h: 200, size: 150, align: "left" },
  quote: { cx: 660, cy: 1730, r: 150 },
};

export const TEMPLATES: Template[] = [classic21, classic, circles, scatter];

export function templateById(id: string | null | undefined): Template {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}
