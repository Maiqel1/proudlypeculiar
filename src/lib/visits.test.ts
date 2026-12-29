import { describe, expect, it } from "vitest";
import { cleanSource, normalisePath, sourceFrom } from "./visits";

describe("normalisePath", () => {
  it("keeps known pages and drops queries and slashes", () => {
    expect(normalisePath("/")).toBe("/");
    expect(normalisePath("/jar/?write=1")).toBe("/jar");
    expect(normalisePath("/board/edit?year=2025")).toBe("/board/edit");
  });

  it("never stores invite tokens or issue slugs", () => {
    expect(normalisePath("/cover-story/i/abc123secret")).toBe("/cover-story/i/…");
    expect(normalisePath("/cover-story/ada-farewell")).toBe("/cover-story/…");
    expect(normalisePath("/cover-story/ada-farewell/read")).toBe("/cover-story/…/read");
    expect(normalisePath("/cover-story/sample")).toBe("/cover-story/sample");
  });

  it("skips admin and sign-in pages", () => {
    expect(normalisePath("/admin")).toBeNull();
    expect(normalisePath("/admin/cover-story")).toBeNull();
    expect(normalisePath("/auth/callback?code=x")).toBeNull();
  });

  it("buckets anything else", () => {
    expect(normalisePath("/wp-login.php")).toBe("other");
  });
});

describe("sourceFrom", () => {
  it("prefers the src tag", () => {
    expect(sourceFrom("ig", "https://google.com/", "proudlypeculiar.org")).toBe("instagram");
    expect(sourceFrom("wa", "", "proudlypeculiar.org")).toBe("whatsapp");
    expect(sourceFrom("share", "", "proudlypeculiar.org")).toBe("share");
    expect(sourceFrom("Newsletter!", "", "proudlypeculiar.org")).toBe("newsletter");
  });

  it("reads the referring site", () => {
    expect(sourceFrom(null, "https://l.instagram.com/?u=x", "proudlypeculiar.org")).toBe("instagram");
    expect(sourceFrom(null, "android-app://com.instagram.android/", "proudlypeculiar.org")).toBe("instagram");
    expect(sourceFrom(null, "https://www.google.com.ng/", "proudlypeculiar.org")).toBe("google");
    expect(sourceFrom(null, "https://t.co/abc", "proudlypeculiar.org")).toBe("x");
    expect(sourceFrom(null, "https://someblog.com/post", "proudlypeculiar.org")).toBe("someblog.com");
  });

  it("treats no referrer and our own site as direct", () => {
    expect(sourceFrom(null, "", "proudlypeculiar.org")).toBe("direct");
    expect(sourceFrom(null, "https://proudlypeculiar.org/jar", "proudlypeculiar.org")).toBe("direct");
    expect(sourceFrom(null, "https://proudlypeculiarplace.vercel.app/", "proudlypeculiarplace.vercel.app")).toBe("direct");
  });
});

describe("cleanSource", () => {
  it("keeps it short and safe", () => {
    expect(cleanSource("<script>")).toBe("script");
    expect(cleanSource("")).toBe("other");
    expect(cleanSource("a".repeat(80))).toHaveLength(40);
  });
});
