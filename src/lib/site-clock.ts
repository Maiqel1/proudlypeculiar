import { cacheLife } from "next/cache";
import { boardYearFor, launchStates } from "./launch";

export async function getSiteClock() {
  "use cache";
  cacheLife("hours");
  const now = Date.now();
  const year = Number(new Intl.DateTimeFormat("en-GB", { year: "numeric", timeZone: "Africa/Lagos" }).format(now));
  return { now, year, boardYear: boardYearFor(now), launch: launchStates(now) };
}
