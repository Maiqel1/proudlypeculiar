import { authoriseAdmin } from "@/lib/admin-auth";

export async function GET(request: Request) {
  const auth = await authoriseAdmin(request);
  return Response.json({ admin: !auth.error }, { headers: { "Cache-Control": "no-store" } });
}
