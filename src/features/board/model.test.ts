import { describe, expect, it } from "vitest";
import { emptyBoard, placePhoto, slotOf, tape } from "./model";
import { TEMPLATES } from "./templates";

const t = TEMPLATES[0];
const [a, b, c] = t.slots.map((s) => s.id);
const photo = (id: string) => ({ ref: { kind: "local" as const, id }, width: 100, height: 80 });

describe("placePhoto", () => {
  it("tapes a new photo into the chosen spot", () => {
    const board = placePhoto(emptyBoard(t.id, 2026), a, photo("p1"));
    expect(slotOf(board, photo("p1").ref)).toBe(a);
  });

  it("moves a photo instead of copying it", () => {
    const board = placePhoto(tape(emptyBoard(t.id, 2026), a, photo("p1")), b, photo("p1"));
    expect(board.fills[a]).toBeUndefined();
    expect(slotOf(board, photo("p1").ref)).toBe(b);
  });

  it("swaps two photos", () => {
    let board = tape(emptyBoard(t.id, 2026), a, photo("p1"));
    board = tape(board, c, photo("p2"));
    board = placePhoto(board, c, photo("p1"));
    expect(slotOf(board, photo("p1").ref)).toBe(c);
    expect(slotOf(board, photo("p2").ref)).toBe(a);
  });
});
