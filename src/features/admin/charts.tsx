"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";

const ACCENT = "#3B5BFF";
const GRID = "#E4E7F0";
const MUTED = "#4A5068";
const INK = "#0B1026";

const whole = new Intl.NumberFormat("en-GB");
const compact = new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 });

export function fmt(n: number) {
  return n >= 10_000 ? compact.format(n) : whole.format(n);
}

export type Point = { label: string; long: string; value: number };

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

function niceTicks(max: number) {
  if (max <= 0) return [0, 1];
  const raw = max / 3;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag);
  const top = Math.ceil(max / step) * step;
  const out: number[] = [];
  for (let t = 0; t <= top; t += step) out.push(t);
  return out;
}

const H = 176;
const T = 14;
const AXIS = 28;
const LEFT = 36;

type TrendProps = { points: Point[]; kind: "area" | "columns"; unit: string; name: string };

export function TrendChart({ points, kind, unit, name }: TrendProps) {
  const [box, width] = useWidth<HTMLDivElement>();
  const [at, setAt] = useState<number | null>(null);
  const n = points.length;
  const right = kind === "area" ? 40 : 6;
  const plotW = Math.max(0, width - LEFT - right);
  const ticks = niceTicks(Math.max(0, ...points.map((p) => p.value)));
  const top = ticks[ticks.length - 1];
  const y = (v: number) => T + (H - T) * (1 - v / top);
  const band = n ? plotW / n : 0;
  const x = (i: number) => (kind === "area" ? LEFT + (n <= 1 ? plotW / 2 : (i * plotW) / (n - 1)) : LEFT + i * band + band / 2);
  const barW = Math.max(1, Math.min(24, band - 2));
  const last = points[n - 1];

  function pick(e: PointerEvent<SVGSVGElement>) {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left - LEFT;
    const i = kind === "area" ? Math.round(px / (plotW / Math.max(1, n - 1))) : Math.floor(px / band);
    setAt(Math.min(n - 1, Math.max(0, i)));
  }

  function keys(e: KeyboardEvent<SVGSVGElement>) {
    if (e.key === "ArrowLeft") setAt((a) => Math.max(0, (a ?? n - 1) - 1));
    else if (e.key === "ArrowRight") setAt((a) => Math.min(n - 1, (a ?? 0) + 1));
    else if (e.key === "Home") setAt(0);
    else if (e.key === "End") setAt(n - 1);
    else return;
    e.preventDefault();
  }

  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.value)}`).join("");
  const xLabels = [...new Set([0, Math.floor((n - 1) / 2), n - 1])].filter((i) => i >= 0 && i < n);
  const hover = at !== null ? points[at] : null;
  const tipLeft = at !== null ? Math.min(Math.max(0, x(at) - 70), Math.max(0, width - 140)) : 0;

  return (
    <div ref={box} className="relative">
      {width > 0 && n > 0 && (
        <svg
          width={width}
          height={H + AXIS}
          tabIndex={0}
          role="img"
          aria-label={`${name}. ${last ? `Latest: ${fmt(last.value)} ${unit} on ${last.long}.` : ""} Use the arrow keys to read each day, or show the table.`}
          className="block touch-pan-y focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={() => setAt(null)}
          onFocus={() => setAt(n - 1)}
          onBlur={() => setAt(null)}
          onKeyDown={keys}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={LEFT} x2={width - right} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} shapeRendering="crispEdges" />
              <text x={LEFT - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fontWeight={600} fill={MUTED} style={{ fontVariantNumeric: "tabular-nums" }}>
                {fmt(t)}
              </text>
            </g>
          ))}
          {kind === "area" ? (
            <>
              <path d={`${line}L${x(n - 1)},${y(0)}L${x(0)},${y(0)}Z`} fill={ACCENT} fillOpacity={0.1} />
              <path d={line} fill="none" stroke={ACCENT} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              {at !== null && <line x1={x(at)} x2={x(at)} y1={T} y2={H} stroke={INK} strokeOpacity={0.3} strokeWidth={1} />}
              {last && (
                <>
                  <circle cx={x(n - 1)} cy={y(last.value)} r={4} fill={ACCENT} stroke="#fff" strokeWidth={2} />
                  <text x={x(n - 1) + 9} y={y(last.value) + 4} fontSize={12} fontWeight={800} fill={INK}>
                    {fmt(last.value)}
                  </text>
                </>
              )}
              {hover && at !== n - 1 && <circle cx={x(at!)} cy={y(hover.value)} r={4} fill={ACCENT} stroke="#fff" strokeWidth={2} />}
            </>
          ) : (
            points.map((p, i) => {
              if (p.value <= 0) return null;
              const top = y(p.value);
              const h = y(0) - top;
              const r = Math.min(4, h / 2, barW / 2);
              return (
                <g key={p.long} opacity={at === null || at === i ? 1 : 0.55}>
                  <rect x={x(i) - barW / 2} y={top} width={barW} height={h} rx={r} fill={ACCENT} />
                  <rect x={x(i) - barW / 2} y={top + h / 2} width={barW} height={h / 2} fill={ACCENT} />
                </g>
              );
            })
          )}
          <line x1={LEFT} x2={width - right} y1={y(0)} y2={y(0)} stroke={GRID} strokeWidth={1} shapeRendering="crispEdges" />
          {xLabels.map((i, k) => (
            <text
              key={i}
              x={kind === "area" ? x(i) : k === 0 ? LEFT : k === xLabels.length - 1 ? width - right : x(i)}
              y={H + 20}
              textAnchor={k === 0 ? "start" : k === xLabels.length - 1 ? "end" : "middle"}
              fontSize={11}
              fontWeight={600}
              fill={MUTED}
            >
              {points[i].label}
            </text>
          ))}
        </svg>
      )}
      {hover && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-2 z-10 w-[140px] -translate-y-full rounded-[12px] border border-line bg-white px-3 py-2 shadow-[0_8px_20px_rgba(11,16,38,.12)]"
          style={{ left: tipLeft }}
        >
          <p className="flex items-center gap-2 text-[15px] font-black">
            <span className="h-0.5 w-3 rounded-full bg-accent" />
            {fmt(hover.value)}
          </p>
          <p className="text-[12px] font-semibold text-muted">
            {unit}, {hover.long}
          </p>
        </div>
      )}
    </div>
  );
}

type ChartCardProps = { title: string; caption?: ReactNode; head: [string, string]; rows: Point[]; children: ReactNode };

export function ChartCard({ title, caption, head, rows, children }: ChartCardProps) {
  const [table, setTable] = useState(false);
  return (
    <figure className="flex flex-col gap-4 rounded-card border border-line bg-card p-5 lg:p-6">
      <figcaption className="flex items-start justify-between gap-3">
        <span>
          <span className="block text-[19px] font-black tracking-[-0.03em]">{title}</span>
          {caption && <span className="mt-0.5 block text-[13px] font-semibold text-muted">{caption}</span>}
        </span>
        <Button variant="link" size="sm" className="shrink-0 px-0" aria-pressed={table} onClick={() => setTable((t) => !t)}>
          {table ? "Show chart" : "Show table"}
        </Button>
      </figcaption>
      {table ? (
        <div className="max-h-[260px] overflow-y-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="sticky top-0 bg-card text-muted">
              <tr>
                <th className="py-1.5 font-bold">{head[0]}</th>
                <th className="py-1.5 text-right font-bold">{head[1]}</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {[...rows].reverse().map((r) => (
                <tr key={r.long} className="border-t border-line">
                  <td className="py-1.5 font-semibold">{r.long}</td>
                  <td className="py-1.5 text-right font-extrabold">{fmt(r.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="pt-8">{children}</div>
      )}
    </figure>
  );
}

export type Bar = { name: string; count: number; dot?: string };

export function RankedBars({ rows, label, empty = "Nothing yet." }: { rows: Bar[]; label: string; empty?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  if (!rows.length || rows.every((r) => r.count === 0)) return <p className="text-[14px] font-semibold text-muted">{empty}</p>;
  return (
    <ul aria-label={label} className="flex flex-col gap-3">
      {rows.map((r) => (
        <li key={r.name}>
          <p className="flex items-center gap-2 text-[13px] font-bold">
            {r.dot && <span className="size-2.5 shrink-0 rounded-full shadow-[0_0_0_1px_rgba(11,16,38,.18)]" style={{ background: r.dot }} />}
            <span className="min-w-0 break-words">{r.name}</span>
          </p>
          <p className="mt-1.5 flex items-center gap-2">
            <span
              className="h-3 rounded-r-[4px] bg-accent"
              style={{ width: `calc((100% - 3.5rem) * ${r.count / max})`, minWidth: r.count ? 2 : 0 }}
            />
            <span className="text-[13px] font-extrabold">{fmt(r.count)}</span>
          </p>
        </li>
      ))}
    </ul>
  );
}

type TileProps = { label: string; value: number; before?: number; period: string };

export function StatTile({ label, value, before, period }: TileProps) {
  const diff = before === undefined ? null : value - before;
  return (
    <div className="rounded-tile border border-line bg-card p-4 lg:p-5">
      <p className="text-[13px] font-bold text-muted">{label}</p>
      <p className="mt-1.5 text-[32px] leading-none font-black tracking-[-0.04em] lg:text-[40px]">{fmt(value)}</p>
      {diff !== null && (
        <p className="mt-2 text-[12px] leading-snug font-semibold text-muted">
          {diff === 0 ? `Same as the ${period} before` : `${diff > 0 ? "+" : "−"}${fmt(Math.abs(diff))} on the ${period} before`}
        </p>
      )}
    </div>
  );
}

export function Figures({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="flex flex-col">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-baseline justify-between gap-4 border-t border-line py-2 first:border-t-0">
          <dt className="text-[14px] font-semibold text-muted">{k}</dt>
          <dd className="text-[16px] font-extrabold">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
