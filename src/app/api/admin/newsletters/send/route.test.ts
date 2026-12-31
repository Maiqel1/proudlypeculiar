import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ADMIN, adminRequest, fakeDb, stubFetch, type Reply } from "@/test/fake-db";

process.env.RESEND_API_KEY = "re_test";
process.env.UNSUBSCRIBE_SECRET = "s3cret";
const ID = "33333333-3333-4333-8333-333333333333";
const letter = { id: ID, subject: "News", heading: "Hello", body: "Body", cta_label: "", cta_url: "" };
let status = "draft";
let budget = 100;
let pending: { user_id: string; email: string }[] = [];
const db = fakeDb((c): Reply | undefined => {
  if (c.table === "newsletters" && c.ops.some((o) => o[0] === "maybeSingle")) return { data: { ...letter, status } };
  if (c.table === "newsletters" && c.ops[0][0] === "select") return { data: status === "sending" ? [letter] : [] };
  if (c.table === "newsletter_sends" && c.ops[0][0] === "select") return { data: pending };
  if (c.table === "rpc:queue_newsletter") {
    status = "sending";
    return { data: pending.length };
  }
  if (c.table === "rpc:take_email_budget") return { data: Math.min(budget, (c.ops[0][1] as { p_want: number }).p_want) };
});
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ adminClient: () => db }));
vi.useFakeTimers({ toFake: ["setTimeout"] });

const { POST } = await import("./route");
const send = (json: unknown) => POST(adminRequest("/api/admin/newsletters/send", { method: "POST", json }));
const people = (n: number) => Array.from({ length: n }, (_, i) => ({ user_id: `u${i}`, email: `p${i}@example.com` }));

async function settle<T>(p: Promise<T>) {
  for (let i = 0; i < 50; i++) await vi.advanceTimersByTimeAsync(1000);
  return p;
}

describe("sending a newsletter", () => {
  beforeEach(() => {
    process.env.ADMIN_EMAILS = ADMIN.email;
    status = "draft";
    budget = 100;
    pending = people(3);
    db.calls.length = 0;
    db.auth.getUser.mockResolvedValue({ data: { user: ADMIN } });
  });
  afterEach(() => {
    delete process.env.ADMIN_EMAILS;
    vi.unstubAllGlobals();
  });

  it("sends a test only to the admin and leaves the draft alone", async () => {
    const { sent } = stubFetch();
    const res = await send({ id: ID, test: true });
    expect(res.status).toBe(200);
    expect(sent).toHaveLength(1);
    expect(sent[0].body).toMatchObject({ to: ADMIN.email, subject: "[Test] News" });
    expect(db.find("rpc:queue_newsletter")).toHaveLength(0);
  });

  it("queues everyone and sends them in one batch with an unsubscribe link each", async () => {
    const { sent } = stubFetch();
    const res = await settle(send({ id: ID }));
    expect(await res.json()).toEqual({ sent: 3, failed: 0, left: 0 });
    expect(sent).toHaveLength(1);
    expect(sent[0].url).toMatch(/\/emails\/batch$/);
    const mails = sent[0].body as { to: string; headers: Record<string, string>; text: string }[];
    expect(mails.map((m) => m.to)).toEqual(["p0@example.com", "p1@example.com", "p2@example.com"]);
    expect(mails[0].headers["List-Unsubscribe"]).toContain("u=u0");
    expect(mails[0].text).toContain("k=news");
    expect(db.find("newsletters", "update").at(-1)?.ops[0][1]).toMatchObject({ status: "sent" });
  });

  it("stops at the daily limit and keeps the rest for later", async () => {
    stubFetch();
    budget = 2;
    const res = await settle(send({ id: ID }));
    expect(await res.json()).toEqual({ sent: 2, failed: 0, left: 1 });
    expect(db.find("newsletters", "update").some((c) => (c.ops[0][1] as { status?: string }).status === "sent")).toBe(false);
  });

  it("falls back to one at a time when the batch fails and marks the failures", async () => {
    const { fetch } = stubFetch();
    fetch.mockImplementation(async (url: string | URL) => new Response("{}", { status: String(url).endsWith("/batch") ? 500 : 200 }));
    fetch.mockImplementationOnce(async () => new Response("{}", { status: 500 }));
    fetch.mockImplementationOnce(async () => new Response("{}", { status: 500 }));
    const res = await settle(send({ id: ID }));
    expect(await res.json()).toEqual({ sent: 2, failed: 1, left: 0 });
    expect(db.find("newsletter_sends", "update").filter((c) => "failed_at" in (c.ops[0][1] as object))).toHaveLength(1);
  });

  it("won't send one that already went out", async () => {
    stubFetch();
    status = "sent";
    expect((await send({ id: ID })).status).toBe(409);
  });
});
