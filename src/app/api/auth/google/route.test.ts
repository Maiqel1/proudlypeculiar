import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const req = (body: unknown) => new Request("http://x/api/auth/google", { method: "POST", body: JSON.stringify(body) });
const google = vi.fn();

describe("google code swap", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = "client";
    process.env.GOOGLE_CLIENT_SECRET = "shh";
    google.mockReset();
    vi.stubGlobal("fetch", google);
  });
  afterEach(() => {
    delete process.env.GOOGLE_CLIENT_SECRET;
    vi.unstubAllGlobals();
  });

  it("is switched off without the secret", async () => {
    delete process.env.GOOGLE_CLIENT_SECRET;
    expect((await POST(req({ code: "c" }))).status).toBe(503);
  });

  it("needs a code", async () => {
    expect((await POST(req({}))).status).toBe(400);
    expect(google).not.toHaveBeenCalled();
  });

  it("swaps the code for an id token", async () => {
    google.mockResolvedValue(new Response(JSON.stringify({ id_token: "id", access_token: "at" })));
    const res = await POST(req({ code: "c" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ idToken: "id", accessToken: "at" });
    const sent = new URLSearchParams(google.mock.calls[0][1].body as URLSearchParams);
    expect(sent.get("redirect_uri")).toBe("postmessage");
    expect(sent.get("client_secret")).toBe("shh");
  });

  it("passes on a rejected code", async () => {
    google.mockResolvedValue(new Response(JSON.stringify({ error: "invalid_grant" }), { status: 400 }));
    expect((await POST(req({ code: "c" }))).status).toBe(400);
  });
});
