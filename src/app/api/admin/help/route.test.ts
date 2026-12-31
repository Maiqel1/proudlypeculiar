import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ADMIN, adminRequest, fakeDb, stubFetch, type Reply } from "@/test/fake-db";

process.env.RESEND_API_KEY = "re_test";
const ID = "11111111-1111-4111-8111-111111111111";
let budget = 10;
const db = fakeDb((c): Reply | undefined => {
  if (c.table === "help_requests" && c.ops.some((o) => o[0] === "maybeSingle")) return { data: { id: ID, email: "ada@example.com", message: "Line one\nLine two" } };
  if (c.table === "rpc:take_email_budget") return { data: budget };
});
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ adminClient: () => db }));

const { GET, PATCH, POST } = await import("./route");

describe("admin help inbox", () => {
  beforeEach(() => {
    process.env.ADMIN_EMAILS = ADMIN.email;
    budget = 10;
    db.calls.length = 0;
    db.auth.getUser.mockResolvedValue({ data: { user: ADMIN } });
  });
  afterEach(() => {
    delete process.env.ADMIN_EMAILS;
    vi.unstubAllGlobals();
  });

  it("turns away anyone not on the list", async () => {
    db.auth.getUser.mockResolvedValue({ data: { user: { id: "x", email: "someone@example.com" } } });
    expect((await GET(adminRequest("/api/admin/help"))).status).toBe(403);
    expect((await POST(adminRequest("/api/admin/help", { method: "POST", json: { id: ID, body: "Hi" } }))).status).toBe(403);
  });

  it("only takes the three statuses", async () => {
    expect((await PATCH(adminRequest("/api/admin/help", { method: "PATCH", json: { id: ID, status: "deleted" } }))).status).toBe(400);
    expect((await PATCH(adminRequest("/api/admin/help", { method: "PATCH", json: { id: ID, status: "done" } }))).status).toBe(200);
    expect(db.find("help_requests", "update")[0].ops).toContainEqual(["eq", "id", ID]);
  });

  it("emails the reply, quotes their message, and lets them answer the admin", async () => {
    const { sent } = stubFetch();
    const res = await POST(adminRequest("/api/admin/help", { method: "POST", json: { id: ID, body: "Try the code again." } }));
    expect(res.status).toBe(200);
    expect(sent).toHaveLength(1);
    const mail = sent[0].body as { to: string; reply_to: string; text: string };
    expect(mail.to).toBe("ada@example.com");
    expect(mail.reply_to).toBe(ADMIN.email);
    expect(mail.text).toContain("> Line one\n> Line two");
    expect(db.find("help_replies", "insert")).toHaveLength(1);
    expect(db.find("help_requests", "update")[0].ops[0][1]).toMatchObject({ status: "replied" });
  });

  it("doesn't send or record anything when today's limit is used up", async () => {
    const { sent } = stubFetch();
    budget = 0;
    expect((await POST(adminRequest("/api/admin/help", { method: "POST", json: { id: ID, body: "Hi" } }))).status).toBe(429);
    expect(sent).toHaveLength(0);
    expect(db.find("help_replies", "insert")).toHaveLength(0);
  });

  it("doesn't mark it replied when the email fails", async () => {
    stubFetch(false);
    expect((await POST(adminRequest("/api/admin/help", { method: "POST", json: { id: ID, body: "Hi" } }))).status).toBe(502);
    expect(db.find("help_replies", "insert")).toHaveLength(0);
  });
});
