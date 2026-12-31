import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ADMIN, adminRequest, fakeDb, type Reply } from "@/test/fake-db";

const ID = "22222222-2222-4222-8222-222222222222";
let draftExists = true;
const db = fakeDb((c): Reply | undefined => {
  if (c.table !== "newsletters") return;
  const op = c.ops[0][0];
  if (op === "insert") return { data: { id: ID, ...(c.ops[0][1] as object) } };
  if (op === "update") return { data: draftExists ? { id: ID } : null };
  if (op === "delete") return { data: draftExists ? [{ id: ID }] : [] };
});
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ adminClient: () => db }));

const { POST, DELETE } = await import("./route");
const save = (json: unknown) => POST(adminRequest("/api/admin/newsletters", { method: "POST", json }));
const base = { subject: "New year", heading: "Hello 2027", body: "First line\n\nSecond" };

describe("newsletter drafts", () => {
  beforeEach(() => {
    process.env.ADMIN_EMAILS = ADMIN.email;
    draftExists = true;
    db.calls.length = 0;
    db.auth.getUser.mockResolvedValue({ data: { user: ADMIN } });
  });
  afterEach(() => {
    delete process.env.ADMIN_EMAILS;
  });

  it("needs a subject and a message", async () => {
    expect((await save({ ...base, subject: "" })).status).toBe(400);
    expect((await save({ ...base, body: " " })).status).toBe(400);
  });

  it("wants both the button words and its link, and only web links", async () => {
    expect((await save({ ...base, ctaLabel: "Open" })).status).toBe(400);
    expect((await save({ ...base, ctaUrl: "/jar" })).status).toBe(400);
    expect((await save({ ...base, ctaLabel: "Open", ctaUrl: "javascript:alert(1)" })).status).toBe(400);
  });

  it("turns a link on the site into a full address and records who wrote it", async () => {
    const res = await save({ ...base, ctaLabel: "Open the jar", ctaUrl: "/jar" });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ cta_url: "https://proudlypeculiar.org/jar", created_by: ADMIN.email });
  });

  it("only edits drafts", async () => {
    draftExists = false;
    expect((await save({ ...base, id: ID })).status).toBe(409);
    expect(db.find("newsletters", "update")[0].ops).toContainEqual(["eq", "status", "draft"]);
  });

  it("only deletes drafts", async () => {
    draftExists = false;
    expect((await DELETE(adminRequest("/api/admin/newsletters", { method: "DELETE", json: { id: ID } }))).status).toBe(409);
    draftExists = true;
    expect((await DELETE(adminRequest("/api/admin/newsletters", { method: "DELETE", json: { id: ID } }))).status).toBe(200);
  });
});
