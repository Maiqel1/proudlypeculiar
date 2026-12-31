import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ADMIN, adminRequest, fakeDb, type Reply } from "@/test/fake-db";

const ID = "44444444-4444-4444-8444-444444444444";
let files: { id: string | null; name: string }[] = [];
const db = fakeDb((c): Reply | undefined => {
  if (c.table === "rpc:admin_find_person") return { data: { id: ID, email: "ada@example.com" } };
  if (c.table === "help_requests") return { count: 2 };
  if (c.table === "storage:memories:list") {
    const out = files;
    files = [];
    return { data: out };
  }
});
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ adminClient: () => db }));

const { GET, PATCH, DELETE } = await import("./route");
const del = (json: unknown) => DELETE(adminRequest("/api/admin/people", { method: "DELETE", json }));
const owner = (email: string) => db.auth.admin.getUserById.mockResolvedValue({ data: { user: { id: ID, email } }, error: null });

describe("find a person", () => {
  beforeEach(() => {
    process.env.ADMIN_EMAILS = `${ADMIN.email},other.admin@example.com`;
    files = [];
    db.calls.length = 0;
    db.auth.getUser.mockResolvedValue({ data: { user: ADMIN } });
    db.auth.admin.deleteUser.mockClear();
  });
  afterEach(() => {
    delete process.env.ADMIN_EMAILS;
  });

  it("needs a full email to look up", async () => {
    expect((await GET(adminRequest("/api/admin/people?email=ada"))).status).toBe(400);
  });

  it("looks up by email, lower-cased", async () => {
    const res = await GET(adminRequest("/api/admin/people?email=%20Ada@Example.com"));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ email: "ada@example.com", help: 2, isAdmin: false });
    expect(db.find("rpc:admin_find_person")[0].ops[0][1]).toEqual({ p_email: "ada@example.com" });
  });

  it("only changes the two email switches", async () => {
    expect((await PATCH(adminRequest("/api/admin/people", { method: "PATCH", json: { id: ID, display_name: "x" } }))).status).toBe(400);
    expect((await PATCH(adminRequest("/api/admin/people", { method: "PATCH", json: { id: ID, newsletter: false } }))).status).toBe(200);
    expect(db.find("profiles", "update")[0].ops[0][1]).toEqual({ newsletter: false });
  });

  it("won't delete when the typed email doesn't match the account", async () => {
    owner("ada@example.com");
    expect((await del({ id: ID, email: "bob@example.com" })).status).toBe(409);
    expect(db.auth.admin.deleteUser).not.toHaveBeenCalled();
  });

  it("won't delete an admin", async () => {
    owner("other.admin@example.com");
    expect((await del({ id: ID, email: "other.admin@example.com" })).status).toBe(409);
    expect(db.auth.admin.deleteUser).not.toHaveBeenCalled();
  });

  it("removes their files, the account and their notify-me rows", async () => {
    owner("ada@example.com");
    files = [
      { id: "f1", name: "a.jpg" },
      { id: null, name: "folder" },
    ];
    const res = await del({ id: ID, email: "Ada@example.com" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, files: 1 });
    expect(db.auth.admin.deleteUser).toHaveBeenCalledWith(ID);
    expect(db.find("waitlist", "delete")[0].ops).toContainEqual(["eq", "email", "ada@example.com"]);
  });
});
