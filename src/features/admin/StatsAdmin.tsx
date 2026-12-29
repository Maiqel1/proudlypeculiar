"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { FilterTabs } from "@/components/ui/Chips";
import { ArrowRight } from "@/components/ui/icons";
import { useSession } from "@/features/auth/session";
import { TEMPLATES } from "@/features/board/templates";
import { cn } from "@/lib/cn";
import { isPaperColor, PAPER } from "@/lib/palette";
import { call } from "./call";
import { ChartCard, Figures, fmt, RankedBars, StatTile, TrendChart, type Bar, type Point } from "./charts";

type Named = { name: string; count: number };
type Day = { day: string; visits: number; views: number; signups: number; notes: number };

type Stats = {
  days: number;
  generated_at: string;
  series: Day[];
  visits: { visits: number; visits_prev: number; views: number; sources: Named[]; pages: Named[] };
  people: { total: number; new: number; new_prev: number; active: number; active_prev: number; google: number; email: number; reminders_on: number };
  board: { total: number; new: number; new_prev: number; exported: number; photos: number; photos_new: number; layouts: Named[] };
  jar: { total: number; new: number; new_prev: number; writers: number; own_colours: number; colours: (Named & { color: string | null })[] };
  dates: {
    total: number;
    new: number;
    new_prev: number;
    logged: number;
    with_photos: number;
    rated: number;
    avg_rating: number | null;
    own_ideas: number;
    ideas: Named[];
  };
  cover: { total: number; new: number; unlocked: number; published: number; letters: number; letters_new: number };
  waitlist: (Named & { notified: number })[];
  emails: { reminded: number; reminded_recent: number; launch_notices: number };
};

const RANGES = [
  { id: "7", label: "7 days" },
  { id: "30", label: "30 days" },
  { id: "90", label: "90 days" },
  { id: "365", label: "A year" },
];

const SOURCES: Record<string, string> = {
  direct: "Direct or not known",
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  share: "Shared from the site",
  facebook: "Facebook",
  google: "Google",
  gmail: "Gmail",
  x: "X",
  tiktok: "TikTok",
  bing: "Bing",
  linkedin: "LinkedIn",
  youtube: "YouTube",
};

const PAGES: Record<string, string> = {
  "/": "Home",
  "/board": "Board: pick a layout",
  "/board/edit": "Board: filling it",
  "/board/export": "Board: saving the image",
  "/board/archive": "Board: past boards",
  "/jar": "Gratitude Jar",
  "/jar/write": "Jar: writing a note",
  "/jar/archive": "Jar: looking back",
  "/dates": "Solo Date Jar",
  "/dates/log": "Solo Date: their dates",
  "/cover-story": "Cover Story",
  "/cover-story/sample": "Cover Story: sample issue",
  "/cover-story/new": "Cover Story: DIY link",
  "/cover-story/…": "Cover Story: an organiser's issue",
  "/cover-story/…/read": "Cover Story: reading an issue",
  "/cover-story/i/…": "Cover Story: writing a letter",
  "/privacy": "Privacy",
  "/terms": "Terms",
  other: "Other pages",
};

const FEATURES: Record<string, string> = { dates: "Solo Date Jar", "cover-story": "Cover Story" };

const dayFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const longFmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const stampFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const asDate = (day: string) => new Date(`${day}T12:00:00Z`);

function daily(series: Day[], key: "visits" | "signups"): Point[] {
  return series.map((d) => ({ label: dayFmt.format(asDate(d.day)), long: longFmt.format(asDate(d.day)), value: d[key] }));
}

function weekly(series: Day[], key: "visits" | "signups"): Point[] {
  const out: Point[] = [];
  for (let end = series.length; end > 0; end -= 7) {
    const chunk = series.slice(Math.max(0, end - 7), end);
    const first = asDate(chunk[0].day);
    out.unshift({ label: dayFmt.format(first), long: `week from ${longFmt.format(first)}`, value: chunk.reduce((s, d) => s + d[key], 0) });
  }
  return out;
}

const layoutName = (id: string) => TEMPLATES.find((t) => t.id === id)?.name ?? id;

function Card({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-4 rounded-card border border-line bg-card p-5 lg:p-6", className)}>
      <h2 className="text-[19px] font-black tracking-[-0.03em]">{title}</h2>
      {children}
    </section>
  );
}

function Sub({ children }: { children: ReactNode }) {
  return <h3 className="pt-2 text-[14px] font-extrabold">{children}</h3>;
}

export function StatsAdmin() {
  const session = useSession();
  const userId = session.status === "in" ? session.user.id : null;
  const [days, setDays] = useState("30");
  const [tick, setTick] = useState(0);
  const [data, setData] = useState<{ key: string; stats: Stats } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const key = `${days}:${tick}`;

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    (async () => {
      try {
        const stats = (await call(`/api/admin/stats?days=${days}`)) as Stats;
        if (!alive) return;
        setData({ key: `${days}:${tick}`, stats });
        setError(null);
      } catch (e) {
        if (alive) setError((e as Error).message);
      }
    })();
    return () => {
      alive = false;
    };
  }, [userId, days, tick]);

  const s = data?.stats;
  const stale = data !== null && data.key !== key;
  const period = s ? (s.days === 365 ? "year" : `${s.days} days`) : "";
  const inRange = s ? (s.days === 365 ? "this year" : `in the last ${s.days} days`) : "";
  const byWeek = (s?.days ?? 0) > 31;

  return (
    <section className="flex flex-col gap-6 pt-4 pb-16 lg:pt-10">
      <div className="flex flex-col gap-3">
        <h1 className="display text-[40px] sm:text-[52px] lg:text-[64px]">Site stats</h1>
        <p className="max-w-[60ch] text-[15px] leading-[1.55] font-medium text-muted">
          Numbers only. Nobody&apos;s notes, photos or date logs show up here. Days run on Lagos time.
        </p>
        <Link href="/admin/cover-story" className="inline-flex min-h-11 items-center gap-2 self-start text-[15px] font-extrabold text-accent">
          Unlock Cover Story issues
          <ArrowRight size={16} />
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <FilterTabs label="Time range" options={RANGES} value={days} onChange={setDays} />
        {s && (
          <button type="button" onClick={() => setTick((t) => t + 1)} className="min-h-10 text-[12px] font-bold text-muted underline underline-offset-4">
            Updated {stampFmt.format(new Date(s.generated_at))}. Refresh
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="text-[15px] font-bold">
          {error}
        </p>
      )}
      {!s && !error && <p className="text-[15px] font-semibold text-muted">Adding it all up…</p>}

      {s && (
        <div className={cn("flex flex-col gap-6 transition-opacity", stale && "opacity-60")} aria-busy={stale}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            <StatTile label="Visits" value={s.visits.visits} before={s.visits.visits_prev} period={period} />
            <StatTile label="New people" value={s.people.new} before={s.people.new_prev} period={period} />
            <StatTile label="Active people" value={s.people.active} before={s.people.active_prev} period={period} />
            <StatTile label="Notes written" value={s.jar.new} before={s.jar.new_prev} period={period} />
            <StatTile label="Boards started" value={s.board.new} before={s.board.new_prev} period={period} />
            <StatTile label="Dates pulled" value={s.dates.new} before={s.dates.new_prev} period={period} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard
              title="Visits"
              caption={`${fmt(s.visits.visits)} visits and ${fmt(s.visits.views)} pages opened`}
              head={["Day", "Visits"]}
              rows={daily(s.series, "visits")}
            >
              <TrendChart points={daily(s.series, "visits")} kind="area" unit="visits" name={`Visits per day ${inRange}`} />
            </ChartCard>
            <ChartCard
              title="New people"
              caption={byWeek ? "Sign-ups per week" : "Sign-ups per day"}
              head={[byWeek ? "Week" : "Day", "Sign-ups"]}
              rows={byWeek ? weekly(s.series, "signups") : daily(s.series, "signups")}
            >
              <TrendChart
                points={byWeek ? weekly(s.series, "signups") : daily(s.series, "signups")}
                kind="columns"
                unit="sign-ups"
                name={`Sign-ups per ${byWeek ? "week" : "day"} ${inRange}`}
              />
            </ChartCard>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Where visits come from">
              <RankedBars label="Visits by source" rows={s.visits.sources.map((r) => ({ name: SOURCES[r.name] ?? r.name, count: r.count }))} />
              <p className="text-[12px] leading-snug font-semibold text-muted">
                WhatsApp and many Instagram links don&apos;t say where they came from. Share proudlypeculiar.org/?src=ig and ?src=wa so they&apos;re
                counted.
              </p>
            </Card>
            <Card title="Most opened pages">
              <RankedBars label="Pages opened" rows={s.visits.pages.map((r) => ({ name: PAGES[r.name] ?? r.name, count: r.count }))} />
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
            <Card title="Gratitude Board">
              <Figures
                rows={[
                  ["Boards in total", fmt(s.board.total)],
                  [`Started ${inRange}`, fmt(s.board.new)],
                  ["Saved as an image", fmt(s.board.exported)],
                  ["Photos uploaded", fmt(s.board.photos)],
                  [`Photos ${inRange}`, fmt(s.board.photos_new)],
                ]}
              />
              <Sub>Layouts worked on {inRange}</Sub>
              <RankedBars label="Layouts" rows={s.board.layouts.map((r) => ({ name: layoutName(r.name), count: r.count }))} />
            </Card>

            <Card title="Gratitude Jar">
              <Figures
                rows={[
                  ["Notes in total", fmt(s.jar.total)],
                  [`Written ${inRange}`, fmt(s.jar.new)],
                  [`People writing ${inRange}`, fmt(s.jar.writers)],
                  ["Colours people made", fmt(s.jar.own_colours)],
                  ["Weekly reminder on", fmt(s.people.reminders_on)],
                ]}
              />
              <Sub>Notes by colour, {inRange}</Sub>
              <RankedBars
                label="Notes by colour"
                rows={s.jar.colours.map(
                  (r): Bar => ({ name: r.name, count: r.count, dot: r.color && isPaperColor(r.color) ? PAPER[r.color] : undefined }),
                )}
              />
            </Card>

            <Card title="Solo Date Jar">
              <Figures
                rows={[
                  ["Dates pulled in total", fmt(s.dates.total)],
                  [`Pulled ${inRange}`, fmt(s.dates.new)],
                  ["Logged afterwards", fmt(s.dates.logged)],
                  ["Logged with photos", fmt(s.dates.with_photos)],
                  ["Average rating", s.dates.avg_rating === null ? "None yet" : `${s.dates.avg_rating} out of 5`],
                  ["Their own ideas added", fmt(s.dates.own_ideas)],
                ]}
              />
              <Sub>Ideas said yes to most, {inRange}</Sub>
              <RankedBars label="Most-pulled ideas" rows={s.dates.ideas} />
            </Card>

            <Card title="Cover Story">
              <Figures
                rows={[
                  ["Issues in total", fmt(s.cover.total)],
                  [`Started ${inRange}`, fmt(s.cover.new)],
                  ["Unlocked", fmt(s.cover.unlocked)],
                  ["Published", fmt(s.cover.published)],
                  ["Letters received", fmt(s.cover.letters)],
                  [`Letters ${inRange}`, fmt(s.cover.letters_new)],
                ]}
              />
            </Card>

            <Card title="Accounts">
              <Figures
                rows={[
                  ["People in total", fmt(s.people.total)],
                  ["Signed up with Google", fmt(s.people.google)],
                  ["Signed up with an email code", fmt(s.people.email)],
                ]}
              />
            </Card>

            <Card title="Emails and Notify me">
              <Figures
                rows={[
                  ...s.waitlist.map((w): [string, ReactNode] => [`Waiting for ${FEATURES[w.name] ?? w.name}`, fmt(w.count - w.notified)]),
                  ["Launch emails sent", fmt(s.emails.launch_notices)],
                  ["People sent a weekly reminder", fmt(s.emails.reminded)],
                  [`Reminded ${inRange}`, fmt(s.emails.reminded_recent)],
                ]}
              />
            </Card>
          </div>
        </div>
      )}
    </section>
  );
}
