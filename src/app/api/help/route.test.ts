import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeDb, stubFetch, type Reply } from "@/test/fake-db";

process.env.RESEND_API_KEY = "re_test";
let recent = 0;
let budget = 10;
const db = fakeDb((c): Reply | undefined => {
  if (c.table === "help_requests" && c.ops[0]?.[0] === "select") return { count: recent };
  if (c.table === "rpc:take_email_budget") return { data: budget };
});
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ adminClient: () => db }));

const { POST } = await import("./route");

const post = (json: unknown, headers: Record<string, string> = {}) =>
  POST(new Request("http://x/api/help", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(json) }));
const inserted = () => db.find("help_requests", "insert").map((c) => c.ops.find((o) => o[0] === "insert")?.[1]);

describe("help form", () => {
  beforeEach(() => {
    process.env.ADMIN_EMAILS = "kemi@example.com, second@example.com";
    recent = 0;
    budget = 10;
    db.calls.length = 0;
    db.auth.getUser.mockReset();
  });
  afterEach(() => {
    delete process.env.ADMIN_EMAILS;
    vi.unstubAllGlobals();
  });

  it("wants a real email and a message", async () => {
    stubFetch();
    expect((await post({ email: "nope", message: "Help me" })).status).toBe(400);
    expect((await post({ email: "a@b.co", message: "  " })).status).toBe(400);
    expect(inserted()).toHaveLength(0);
  });

  it("stops after five messages a day from one email", async () => {
    const { sent } = stubFetch();
    recent = 5;
    expect((await post({ email: "a@b.co", message: "Still stuck" })).status).toBe(429);
    expect(inserted()).toHaveLength(0);
    expect(sent).toHaveLength(0);
  });

  it("saves the message and emails each admin with reply-to set to the sender", async () => {
    const { sent } = stubFetch();
    db.auth.getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    const res = await post(
      { email: "Ada@Example.com", message: "My code never arrived", page: "/jar" },
      { authorization: "Bearer tok", "user-agent": "Mozilla/5.0 (Linux; Android 13) Chrome/120" },
    );
    expect(res.status).toBe(200);
    expect(inserted()).toEqual([{ email: "ada@example.com", message: "My code never arrived", page: "/jar", device: expect.stringContaining("Android"), user_id: "u1" }]);
    expect(sent.map((s) => (s.body as { to: string }).to)).toEqual(["kemi@example.com", "second@example.com"]);
    expect(sent[0].body).toMatchObject({ reply_to: "ada@example.com", subject: "Help request from ada@example.com" });
  });

  it("drops a page that isn't a path on the site and works signed out", async () => {
    stubFetch();
    await post({ email: "a@b.co", message: "Hello there", page: "https://evil.example" });
    expect(inserted()[0]).toMatchObject({ page: null, user_id: null });
    expect(db.auth.getUser).not.toHaveBeenCalled();
  });

  it("still saves the message when today's email limit is used up", async () => {
    const { sent } = stubFetch();
    budget = 0;
    expect((await post({ email: "a@b.co", message: "Hello there" })).status).toBe(200);
    expect(inserted()).toHaveLength(1);
    expect(sent).toHaveLength(0);
  });
});
