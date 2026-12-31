import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeDb } from "@/test/fake-db";

process.env.UNSUBSCRIBE_SECRET = "s3cret";
const db = fakeDb();
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ adminClient: () => db }));

const { unsubscribeUrl } = await import("@/lib/email");
const { GET, POST } = await import("./route");
const local = (url: string) => url.replace(/^https?:\/\/[^/]+/, "http://x");

describe("unsubscribe", () => {
  beforeEach(() => {
    db.calls.length = 0;
  });

  it("asks before turning the newsletter off", async () => {
    const res = await GET(new Request(local(unsubscribeUrl("u1", "news"))));
    const html = await res.text();
    expect(html).toContain("Unsubscribe from the newsletter?");
    expect(html).toContain("k=news");
  });

  it("turns off only the newsletter for a news link", async () => {
    await POST(new Request(local(unsubscribeUrl("u1", "news")), { method: "POST" }));
    expect(db.find("profiles", "update")[0].ops).toEqual([
      ["update", { newsletter: false }],
      ["eq", "id", "u1"],
    ]);
  });

  it("turns off only the weekly nudge for an old link", async () => {
    await POST(new Request(local(unsubscribeUrl("u1")), { method: "POST" }));
    expect(db.find("profiles", "update")[0].ops[0]).toEqual(["update", { reminder_email: false }]);
  });

  it("refuses a link that was tampered with", async () => {
    const url = local(unsubscribeUrl("u1", "news")).replace("u=u1", "u=u2");
    expect((await POST(new Request(url, { method: "POST" }))).status).toBe(400);
    expect(db.find("profiles")).toHaveLength(0);
  });
});
