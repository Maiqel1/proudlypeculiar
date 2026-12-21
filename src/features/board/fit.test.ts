import { describe, expect, it } from "vitest";
import { clampFill, coverRect, MAX_SCALE } from "./fit";

describe("coverRect", () => {
  it("covers a square slot with a wide photo, centred", () => {
    const r = coverRect(100, 100, 400, 200, { scale: 1, x: 0, y: 0 });
    expect(r.h).toBeCloseTo(100);
    expect(r.w).toBeCloseTo(200);
    expect(r.x).toBeCloseTo(-50);
    expect(r.y).toBeCloseTo(0);
  });

  it("covers a tall slot with a square photo", () => {
    const r = coverRect(100, 200, 500, 500, { scale: 1, x: 0, y: 0 });
    expect(r.w).toBeCloseTo(200);
    expect(r.h).toBeCloseTo(200);
    expect(r.x).toBeCloseTo(-50);
  });

  it("never leaves a gap when panned past the edge", () => {
    const r = coverRect(100, 100, 400, 200, { scale: 1, x: 5, y: 5 });
    expect(r.x).toBeLessThanOrEqual(0);
    expect(r.x + r.w).toBeGreaterThanOrEqual(100);
    expect(r.y).toBeLessThanOrEqual(0);
    expect(r.y + r.h).toBeGreaterThanOrEqual(100);
  });
});

describe("clampFill", () => {
  it("keeps scale between 1 and the max", () => {
    expect(clampFill(100, 100, 100, 100, { scale: 0.2, x: 0, y: 0 }).scale).toBe(1);
    expect(clampFill(100, 100, 100, 100, { scale: 99, x: 0, y: 0 }).scale).toBe(MAX_SCALE);
  });

  it("allows no pan when the photo exactly fits", () => {
    const f = clampFill(100, 100, 100, 100, { scale: 1, x: 0.3, y: -0.3 });
    expect(f.x).toBe(0);
    expect(f.y).toBe(0);
  });

  it("allows panning up to the overflow when zoomed", () => {
    const f = clampFill(100, 100, 100, 100, { scale: 2, x: 9, y: -9 });
    expect(f.x).toBeCloseTo(0.5);
    expect(f.y).toBeCloseTo(-0.5);
  });
});
