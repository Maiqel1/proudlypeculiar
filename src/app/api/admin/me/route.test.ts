import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ADMIN, adminRequest, fakeDb } from "@/test/fake-db";

const db = fakeDb();
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ adminClient: () => db }));

const { GET } = await import("./route");

async function ask(token?: string) {
  const res = await GET(adminRequest("/api/admin/me", {}, token));
  return { status: res.status, body: await res.json() };
}

describe("am I an admin", () => {
  beforeEach(() => {
    process.env.ADMIN_EMAILS = ADMIN.email;
    db.auth.getUser.mockResolvedValue({ data: { user: ADMIN } });
  });
  afterEach(() => {
    delete process.env.ADMIN_EMAILS;
  });

  it("says yes to an admin", async () => {
    expect(await ask()).toEqual({ status: 200, body: { admin: true } });
  });

  it("says no, quietly, to everyone else", async () => {
    db.auth.getUser.mockResolvedValue({ data: { user: { id: "x", email: "someone@example.com" } } });
    expect(await ask()).toEqual({ status: 200, body: { admin: false } });
    expect(await ask("")).toEqual({ status: 200, body: { admin: false } });
  });

  it("says no when no admins are set", async () => {
    delete process.env.ADMIN_EMAILS;
    expect(await ask()).toEqual({ status: 200, body: { admin: false } });
  });
});
