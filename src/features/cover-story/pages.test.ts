import { describe, expect, it } from "vitest";
import type { Submission } from "./model";
import { buildPages, splitText, textCost, BUDGET } from "./pages";

const issue = {
  honoree: "Ada Okafor",
  occasion: "farewell" as const,
  createdAt: "2027-01-30T10:00:00Z",
  coverLines: "The girl who made Lagos feel like home.",
  coverPhotoPath: null,
  introLetter: null,
};

function sub(id: string, over: Partial<Submission> = {}): Submission {
  return {
    id,
    sectionId: null,
    name: `Friend ${id}`,
    letter: "You were the first person to learn my name.",
    photoPaths: [],
    status: "approved",
    sort: Number(id),
    createdAt: "2027-01-30T10:00:00Z",
    ...over,
  };
}

describe("splitText", () => {
  it("keeps every word, in order", () => {
    const text = Array.from({ length: 400 }, (_, i) => `word${i}`).join(" ");
    const chunks = splitText(text, 300, 500);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.join(" ").split(/\s+/)).toEqual(text.split(" "));
  });

  it("respects the budgets", () => {
    const text = "lorem ipsum dolor sit amet ".repeat(200);
    const chunks = splitText(text, BUDGET.first, BUDGET.cont);
    expect(textCost(chunks[0])).toBeLessThanOrEqual(BUDGET.first);
    for (const c of chunks.slice(1)) expect(textCost(c)).toBeLessThanOrEqual(BUDGET.cont);
  });
});

describe("buildPages", () => {
  it("starts with the cover, ends with the back, and has an even count", () => {
    for (let n = 0; n < 6; n++) {
      const pages = buildPages({ issue, sections: [], submissions: Array.from({ length: n }, (_, i) => sub(String(i))) });
      expect(pages[0].kind).toBe("cover");
      expect(pages.at(-1)?.kind).toBe("back");
      expect(pages.length % 2).toBe(0);
      pages.forEach((p, i) => expect(p.no).toBe(i));
    }
  });

  it("leaves out letters that aren't approved", () => {
    const pages = buildPages({
      issue,
      sections: [],
      submissions: [sub("1"), sub("2", { status: "pending" }), sub("3", { status: "hidden" })],
    });
    expect(pages.filter((p) => p.kind === "letter")).toHaveLength(1);
    const cover = pages[0];
    expect(cover.kind === "cover" && cover.count).toBe(1);
  });

  it("groups letters under their section, in section order", () => {
    const sections = [
      { id: "b", name: "Uni gang", sort: 1 },
      { id: "a", name: "The work crew", sort: 0 },
    ];
    const pages = buildPages({
      issue,
      sections,
      submissions: [sub("1", { sectionId: "b" }), sub("2", { sectionId: "a" }), sub("3")],
    });
    const kinds = pages.map((p) => (p.kind === "section" ? `s:${p.name}` : p.kind === "letter" ? `l:${p.name}` : p.kind));
    expect(kinds.slice(0, 6)).toEqual(["cover", "l:Friend 3", "s:The work crew", "l:Friend 2", "s:Uni gang", "l:Friend 1"]);
  });

  it("puts short letters' photos on the page and long ones on their own page", () => {
    const short = sub("1", { photoPaths: ["a.webp", "b.webp"] });
    const long = sub("2", { letter: "so much to say ".repeat(100), photoPaths: ["c.webp"] });
    const three = sub("3", { photoPaths: ["d.webp", "e.webp", "f.webp"] });
    const pages = buildPages({ issue, sections: [], submissions: [short, long, three] });
    const first = pages.find((p) => p.kind === "letter" && p.name === "Friend 1");
    expect(first?.kind === "letter" && first.photos).toEqual(["a.webp", "b.webp"]);
    expect(pages.some((p) => p.kind === "photos" && p.name === "Friend 2")).toBe(true);
    expect(pages.some((p) => p.kind === "photos" && p.name === "Friend 3" && p.photos.length === 3)).toBe(true);
  });
});
