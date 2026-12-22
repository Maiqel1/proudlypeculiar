import { cookies } from "next/headers";
import { Suspense } from "react";
import { Landing } from "@/features/home/Landing";
import { Place } from "@/features/place/Place";
import type { FeatureId, LaunchState } from "@/lib/launch";
import { getSiteClock } from "@/lib/site-clock";

type HomeProps = { boardYear: number; jarYear: number; launch: Record<FeatureId, LaunchState> };

async function hasSession() {
  const store = await cookies();
  return store.getAll().some((c) => /^sb-.+-auth-token(\.\d+)?$/.test(c.name) && c.value.length > 0);
}

async function Home(props: HomeProps) {
  return (await hasSession()) ? <Place {...props} /> : <Landing {...props} />;
}

export default async function HomePage() {
  const { now, boardYear, launch } = await getSiteClock();
  const props = { boardYear, jarYear: new Date(now).getFullYear(), launch };
  return (
    <Suspense fallback={<Landing {...props} />}>
      <Home {...props} />
    </Suspense>
  );
}
