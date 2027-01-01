import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const textkit = require("./textkit-no-lookbehind.cjs");
const css = require("./old-safari-css.cjs");

const WORDS = ["", "-", "--", "a", "a-", "-a", "a-b", "a--b", "a-b-c", "well-known", "x-ray-vision", "--x--y--", "-a-b-", "a---b-c", "mother-in-law's", "2026-27", "a-b--c-d", "ü-ö"];

describe("textkit without lookbehind", () => {
  it("is patched in the real library", () => {
    const { readFileSync } = require("node:fs") as typeof import("node:fs");
    const source = readFileSync(require.resolve("@react-pdf/textkit"), "utf8");
    expect(source).toContain(textkit.ORIGINAL);
    const out = textkit.transform(source) as string;
    expect(out).not.toMatch(/\(\?<[=!]/);
  });

  it("splits and tests exactly like the original pattern", () => {
    const original = /(?<=[^-]-)(?=[^-])/;
    const code = (textkit.transform(textkit.ORIGINAL) as string).replace("const AFTER_DASH =", "return");
    const patched = new Function(code)() as { test: (s: string) => boolean };
    for (const w of WORDS) {
      expect(w.split(patched as unknown as RegExp), w).toEqual(w.split(original));
      expect(patched.test(w), w).toBe(original.test(w));
    }
  });
});

describe("css for old Safari", () => {
  it("drops layers, keeps their order, and adds vh before dvh", async () => {
    const out = (await css.transform(
      "@layer base, utilities; @layer utilities { .a { color: red; height: 100dvh } } @layer base { .a { color: blue } } .b { min-height: calc(100svh - 2px) }",
      "x.css",
    )) as string;
    expect(out).not.toContain("@layer");
    expect(out.indexOf("height: 100vh")).toBeLessThan(out.indexOf("height: 100dvh"));
    expect(out).toContain("min-height: calc(100vh - 2px)");
    expect(out.match(/\.a[^{]*\{[^}]*red/)?.[0].split(":not(#\\#)").length).toBeGreaterThan(out.match(/\.a[^{]*\{[^}]*blue/)?.[0].split(":not(#\\#)").length ?? 0);
  });
});
