import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
const db = { auth: { getUser: vi.fn() }, rpc };
vi.mock("@/lib/supabase/admin", () => ({ adminClient: () => db }));

const { GET } = await import("./route");

const req = (query = "", token = "t") => new Request(`http://x/api/admin/stats${query}`, { headers: token ? { authorization: `Bearer ${token}` } : {} });
const asUser = (email: string) => db.auth.getUser.mockResolvedValue({ data: { user: { email } } });

describe("admin stats", () => {
  beforeEach(() => {
    process.env.ADMIN_EMAILS = "kemi@example.com";
    rpc.mockReset();
    rpc.mockResolvedValue({
      data: {
        days: 30,
        dates: {
          ideas: [
            { name: "Someone's private idea", count: 9, shared: false },
            { name: "Watch the sunrise somewhere you've never been.", count: 4, shared: false },
            { name: "A shared idea from the database", count: 2, shared: true },
          ],
        },
      },
      error: null,
    });
  });
  afterEach(() => {
    delete process.env.ADMIN_EMAILS;
  });

  it("needs a token", async () => {
    expect((await GET(req("", ""))).status).toBe(401);
  });

  it("turns away anyone not on the list", async () => {
    asUser("someone@example.com");
    expect((await GET(req())).status).toBe(403);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("only allows the set ranges", async () => {
    asUser("kemi@example.com");
    await GET(req("?days=90"));
    expect(rpc).toHaveBeenLastCalledWith("admin_stats", { p_days: 90 });
    await GET(req("?days=5000"));
    expect(rpc).toHaveBeenLastCalledWith("admin_stats", { p_days: 30 });
  });

  it("never lists someone's own date idea", async () => {
    asUser("kemi@example.com");
    const body = await (await GET(req())).json();
    expect(body.dates.ideas.map((i: { name: string }) => i.name)).toEqual(["Watch the sunrise somewhere you've never been.", "A shared idea from the database"]);
  });
});
