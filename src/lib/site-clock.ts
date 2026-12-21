import { cacheLife } from "next/cache";
import { boardYearFor, launchStates } from "./launch";

export async function getSiteClock() {
  "use cache";
  cacheLife("hours");
  const now = Date.now();
  return { now, boardYear: boardYearFor(now), launch: launchStates(now) };
}
