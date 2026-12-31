import { vi } from "vitest";

export type Call = { table: string; ops: [string, ...unknown[]][] };
export type Reply = { data?: unknown; error?: unknown; count?: number | null };
type Handler = (call: Call) => Reply | undefined;

const has = (call: Call, op: string, ...args: unknown[]) =>
  call.ops.some(([name, ...rest]) => name === op && args.every((a, i) => JSON.stringify(rest[i]) === JSON.stringify(a)));

export function fakeDb(handler: Handler = () => undefined) {
  const calls: Call[] = [];
  const answer = (call: Call) => {
    const r = handler(call) ?? {};
    return { data: r.data ?? null, error: r.error ?? null, count: r.count ?? null };
  };

  const from = (table: string) => {
    const call: Call = { table, ops: [] };
    calls.push(call);
    const chain: Record<string, unknown> = {};
    for (const op of ["select", "insert", "update", "delete", "eq", "is", "in", "gte", "order", "limit"]) {
      chain[op] = (...args: unknown[]) => {
        call.ops.push([op, ...args]);
        return chain;
      };
    }
    chain.maybeSingle = async () => {
      call.ops.push(["maybeSingle"]);
      return answer(call);
    };
    chain.then = (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) => Promise.resolve(answer(call)).then(resolve, reject);
    return chain;
  };

  const db = {
    calls,
    from: vi.fn(from),
    rpc: vi.fn(async (name: string, args?: unknown) => {
      const call: Call = { table: `rpc:${name}`, ops: [["args", args]] };
      calls.push(call);
      return answer(call);
    }),
    auth: {
      getUser: vi.fn(),
      admin: { getUserById: vi.fn(), deleteUser: vi.fn(async () => ({ error: null })) },
    },
    storage: {
      from: vi.fn((bucket: string) => ({
        list: vi.fn(async () => answer({ table: `storage:${bucket}:list`, ops: [] })),
        remove: vi.fn(async (paths: string[]) => answer({ table: `storage:${bucket}:remove`, ops: [["remove", paths]] })),
      })),
    },
    find: (table: string, op?: string, ...args: unknown[]) => calls.filter((c) => c.table === table && (!op || has(c, op, ...args))),
  };
  return db;
}

export { has };

export function stubFetch(ok = true) {
  const sent: { url: string; body: unknown }[] = [];
  const fetch = vi.fn(async (url: string | URL, init?: RequestInit) => {
    sent.push({ url: String(url), body: init?.body ? JSON.parse(String(init.body)) : null });
    return new Response(JSON.stringify({}), { status: ok ? 200 : 500 });
  });
  vi.stubGlobal("fetch", fetch);
  return { fetch, sent };
}

export const ADMIN = { id: "00000000-0000-4000-8000-00000000000a", email: "kemi@example.com" };

export function adminRequest(url: string, init: RequestInit & { json?: unknown } = {}, token = "t") {
  const { json, ...rest } = init;
  return new Request(`http://x${url}`, {
    ...rest,
    headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), "content-type": "application/json" },
    ...(json !== undefined ? { body: JSON.stringify(json) } : {}),
  });
}
