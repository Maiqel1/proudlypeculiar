import { describe, expect, it } from "vitest";
import { emptyBoard, pickNewer, placePhoto, slotOf, tape } from "./model";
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

describe("pickNewer", () => {
  const at = (iso: string, board = emptyBoard(t.id, 2026)) => ({ ...board, updatedAt: iso });
  const filled = tape(emptyBoard(TEMPLATES[1].id, 2026), TEMPLATES[1].slots[0].id, photo("p1"));

  it("uses the layout just picked when both boards are still empty", () => {
    const picked = at("2026-12-29T10:00:00Z", emptyBoard(TEMPLATES[0].id, 2026));
    const saved = at("2026-12-20T10:00:00Z", emptyBoard(TEMPLATES[1].id, 2026));
    expect(pickNewer(picked, saved)).toBe(picked);
  });

  it("never lets an empty board on this device hide photos saved online", () => {
    const blank = at("2026-12-29T10:00:00Z");
    const saved = at("2026-12-20T10:00:00Z", filled);
    expect(pickNewer(blank, saved)).toBe(saved);
  });

  it("otherwise keeps whichever changed last", () => {
    const older = at("2026-12-20T10:00:00Z", filled);
    const newer = at("2026-12-21T10:00:00Z", filled);
    expect(pickNewer(older, newer)).toBe(newer);
    expect(pickNewer(newer, older)).toBe(newer);
  });
});
