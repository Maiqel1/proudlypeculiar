import { describe, expect, it } from "vitest";
import { splitByYear, type JarNote } from "./model";

const note = (id: string, createdAt: string): JarNote => ({ id, categoryId: "c", body: "A good thing", createdAt, local: false });

describe("splitByYear", () => {
  const notes = [note("a", "2027-01-02T10:00:00"), note("b", "2026-12-30T10:00:00"), note("c", "2026-03-01T10:00:00"), note("d", "2024-06-01T10:00:00")];

  it("keeps only this year's notes in the jar", () => {
    expect(splitByYear(notes, 2026).thisYear?.map((n) => n.id)).toEqual(["b", "c"]);
  });

  it("starts a fresh jar in the new year and remembers the last year with notes", () => {
    const { thisYear, lastYear } = splitByYear(notes.slice(1), 2027);
    expect(thisYear).toEqual([]);
    expect(lastYear).toBe(2026);
  });

  it("has no last year for someone new", () => {
    expect(splitByYear([note("a", "2026-05-01T10:00:00")], 2026).lastYear).toBe(0);
    expect(splitByYear(null, 2026)).toEqual({ thisYear: null, lastYear: 0 });
  });
});
