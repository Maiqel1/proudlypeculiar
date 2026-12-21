export type FeatureId = "board" | "jar" | "dates" | "cover-story";

export type Feature = {
  id: FeatureId;
  name: string;
  href: string;
  opensAt: string;
  teaser: string;
  soonLabel: string;
  opensPhrase: string;
};

export const FEATURES: Record<FeatureId, Feature> = {
  board: {
    id: "board",
    name: "Gratitude Board",
    href: "/board",
    opensAt: "2026-12-01T00:00:00+01:00",
    teaser: "Your year, in one collage.",
    soonLabel: "OPEN",
    opensPhrase: "now",
  },
  jar: {
    id: "jar",
    name: "Gratitude Jar",
    href: "/jar",
    opensAt: "2026-12-01T00:00:00+01:00",
    teaser: "One folded note at a time.",
    soonLabel: "OPEN",
    opensPhrase: "now",
  },
  dates: {
    id: "dates",
    name: "Solo Date Jar",
    href: "/dates",
    opensAt: "2027-01-14T00:00:00+01:00",
    teaser: "Take yourself out. The jar picks where.",
    soonLabel: "JAN 14",
    opensPhrase: "on 14 January",
  },
  "cover-story": {
    id: "cover-story",
    name: "Cover Story",
    href: "/cover-story",
    opensAt: "2027-01-28T00:00:00+01:00",
    teaser: "A magazine about one person, written by everyone who loves them.",
    soonLabel: "LATE JAN",
    opensPhrase: "in late January",
  },
};

export type LaunchState = { open: boolean; daysLeft: number };

const DAY = 86_400_000;

const PREVIEW_ALL = process.env.NEXT_PUBLIC_PREVIEW_ALL === "1";

export function launchState(feature: Feature, now: number): LaunchState {
  if (PREVIEW_ALL) return { open: true, daysLeft: 0 };
  const opens = Date.parse(feature.opensAt);
  const left = opens - now;
  return { open: left <= 0, daysLeft: left <= 0 ? 0 : Math.ceil(left / DAY) };
}

export function launchStates(now: number): Record<FeatureId, LaunchState> {
  return {
    board: launchState(FEATURES.board, now),
    jar: launchState(FEATURES.jar, now),
    dates: launchState(FEATURES.dates, now),
    "cover-story": launchState(FEATURES["cover-story"], now),
  };
}

export function boardYearFor(now: number) {
  const d = new Date(now);
  const year = d.getUTCFullYear();
  return d.getUTCMonth() <= 1 ? year - 1 : year;
}

