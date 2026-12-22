import { describe, expect, it } from "vitest";
import { CANVAS_H, CANVAS_W, TEMPLATES, templateById, type Rect } from "./templates";

const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;

describe("templates", () => {
  it("opens on the 21-photo Classic", () => {
    expect(TEMPLATES[0].id).toBe("classic-21");
    expect(TEMPLATES[0].slots).toHaveLength(21);
    expect(templateById("nope").id).toBe("classic-21");
  });

  it("keeps the old Classic for boards already saved with it", () => {
    expect(templateById("classic").slots).toHaveLength(12);
  });

  for (const t of TEMPLATES.filter((x) => x.slots.every((s) => !s.rotate))) {
    it(`${t.name}: spots stay on the canvas and never overlap`, () => {
      for (const s of t.slots) {
        expect(s.x).toBeGreaterThanOrEqual(0);
        expect(s.y).toBeGreaterThanOrEqual(0);
        expect(s.x + s.w).toBeLessThanOrEqual(CANVAS_W);
        expect(s.y + s.h).toBeLessThanOrEqual(CANVAS_H);
        expect(overlaps(s, t.title)).toBe(false);
      }
      for (let i = 0; i < t.slots.length; i++)
        for (let j = i + 1; j < t.slots.length; j++) expect(overlaps(t.slots[i], t.slots[j])).toBe(false);
      expect(new Set(t.slots.map((s) => s.id)).size).toBe(t.slots.length);
    });
  }

  it("the 21-photo Classic's quote circle covers no photo", () => {
    const t = templateById("classic-21");
    const q = t.quote;
    const box = { x: q.cx - q.r, y: q.cy - q.r, w: q.r * 2, h: q.r * 2 };
    for (const s of t.slots) expect(overlaps(s, box)).toBe(false);
  });
});
