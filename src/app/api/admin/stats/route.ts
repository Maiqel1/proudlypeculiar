import { STARTER_IDEAS } from "@/features/dates/model";
import { authoriseAdmin } from "@/lib/admin-auth";

const RANGES = new Set([7, 30, 90, 365]);
const STARTERS = new Set(STARTER_IDEAS.map((i) => i.idea));

type Idea = { name: string; count: number; shared: boolean };

export async function GET(request: Request) {
  const auth = await authoriseAdmin(request);
  if (auth.error) return auth.error;
  const asked = Number(new URL(request.url).searchParams.get("days"));
  const days = RANGES.has(asked) ? asked : 30;

  const { data, error } = await auth.db.rpc("admin_stats", { p_days: days });
  if (error || !data) return Response.json({ error: "Couldn't load the stats." }, { status: 500 });

  const ideas = ((data.dates?.ideas ?? []) as Idea[])
    .filter((i) => i.shared || STARTERS.has(i.name))
    .slice(0, 5)
    .map(({ name, count }) => ({ name, count }));

  return Response.json({ ...data, dates: { ...data.dates, ideas } }, { headers: { "Cache-Control": "no-store" } });
}
