import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn(async () => ({ error: null }));
vi.mock("@/lib/supabase/admin", () => ({ adminClient: () => ({ rpc }) }));

const { POST } = await import("./route");

const PHONE = "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36 Instagram 300.0";
const hit = (body: unknown, headers: Record<string, string> = {}) =>
  POST(new Request("http://x/api/hit", { method: "POST", body: JSON.stringify(body), headers: { "user-agent": PHONE, "sec-fetch-site": "same-origin", ...headers } }));

describe("visit counter", () => {
  beforeEach(() => {
    process.env.VERCEL_ENV = "production";
    rpc.mockClear();
  });
  afterEach(() => {
    delete process.env.VERCEL_ENV;
  });

  it("counts a page view with a tidy path and source", async () => {
    expect((await hit({ path: "/cover-story/i/secret-token", source: "Instagram", visit: true })).status).toBe(204);
    expect(rpc).toHaveBeenCalledWith("count_view", { p_path: "/cover-story/i/…", p_source: "instagram", p_visit: true });
  });

  it("only counts on the live site", async () => {
    delete process.env.VERCEL_ENV;
    await hit({ path: "/", source: "direct", visit: true });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("ignores bots and link previews", async () => {
    await hit({ path: "/", source: "direct" }, { "user-agent": "Googlebot/2.1" });
    await hit({ path: "/", source: "direct" }, { "user-agent": "WhatsApp/2.23.20.0 A" });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("ignores other sites and admin pages", async () => {
    await hit({ path: "/", source: "direct" }, { "sec-fetch-site": "cross-site" });
    await hit({ path: "/admin", source: "direct" });
    await hit("not json");
    expect(rpc).not.toHaveBeenCalled();
  });
});
