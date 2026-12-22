import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const update = vi.fn();
const db = {
  auth: { getUser: vi.fn() },
  from: vi.fn(() => {
    const q: Record<string, unknown> = {};
    q.select = () => q;
    q.order = () => q;
    q.limit = () => q;
    q.or = () => q;
    q.eq = () => q;
    q.update = (v: unknown) => {
      update(v);
      return q;
    };
    q.maybeSingle = async () => ({ data: { id: "i1", unlocked: true }, error: null });
    q.then = (resolve: (v: unknown) => void) => resolve({ data: [{ id: "i1" }], error: null });
    return q;
  }),
};

vi.mock("@/lib/supabase/admin", () => ({ adminClient: () => db }));

const { GET, POST } = await import("./route");

const req = (init?: RequestInit) => new Request("http://x/api/admin/issues", init);
const asUser = (email: string) => db.auth.getUser.mockResolvedValue({ data: { user: { email } } });

describe("admin issues", () => {
  beforeEach(() => {
    process.env.ADMIN_EMAILS = "kemi@example.com";
    update.mockClear();
  });
  afterEach(() => {
    delete process.env.ADMIN_EMAILS;
  });

  it("is switched off without ADMIN_EMAILS", async () => {
    delete process.env.ADMIN_EMAILS;
    expect((await GET(req({ headers: { authorization: "Bearer t" } }))).status).toBe(503);
  });

  it("needs a token", async () => {
    expect((await GET(req())).status).toBe(401);
  });

  it("turns away anyone not on the list", async () => {
    asUser("someone@example.com");
    expect((await GET(req({ headers: { authorization: "Bearer t" } }))).status).toBe(403);
  });

  it("lists issues for the admin", async () => {
    asUser("Kemi@Example.com");
    const res = await GET(req({ headers: { authorization: "Bearer t" } }));
    expect(res.status).toBe(200);
    expect((await res.json()).issues).toHaveLength(1);
  });

  it("unlocks an issue for the admin", async () => {
    asUser("kemi@example.com");
    const res = await POST(req({ method: "POST", headers: { authorization: "Bearer t" }, body: JSON.stringify({ id: "i1", unlocked: true }) }));
    expect(res.status).toBe(200);
    expect(update).toHaveBeenCalledWith({ unlocked: true });
  });
});
