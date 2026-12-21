import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import {
  M,
  PHOTO_TILT,
  friendsLine,
  madeByLine,
  pageTone,
  photoTone,
  type IssueMeta,
  type LetterPage,
  type Page,
  type PhotosPage,
} from "./pages";

export const cq = (f: number) => `${+(f * 100).toFixed(3)}cqw`;

export const NAMES_SHOWN = 40;

export const PHOTO_LAYOUTS: Record<number, { x: number; y: number; w: number }[]> = {
  1: [{ x: 0.16, y: 0.26, w: 0.68 }],
  2: [
    { x: 0.08, y: 0.18, w: 0.56 },
    { x: 0.36, y: 0.66, w: 0.56 },
  ],
  3: [
    { x: 0.06, y: 0.16, w: 0.5 },
    { x: 0.44, y: 0.42, w: 0.5 },
    { x: 0.12, y: 0.8, w: 0.46 },
  ],
};

type PageViewProps = {
  page: Page;
  meta: IssueMeta;
  urls: Record<string, string>;
  watermark?: boolean;
  className?: string;
};

export function PageView({ page, meta, urls, watermark = false, className }: PageViewProps) {
  return (
    <div className={cn("relative aspect-[148/210] overflow-hidden", className)}>
      <div className="absolute inset-0 overflow-hidden text-ink [container-type:size]" style={{ background: pageTone(page) }}>
        <PageBody page={page} meta={meta} urls={urls} />
        {watermark && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
            <span
              className="rounded-full border-accent font-extrabold whitespace-nowrap text-accent"
              style={{
                fontSize: cq(0.045),
                padding: `${cq(0.02)} ${cq(0.05)}`,
                borderWidth: cq(0.008),
                letterSpacing: ".14em",
                transform: "rotate(-24deg)",
                opacity: 0.55,
                background: "rgba(255,255,255,.55)",
              }}
            >
              PREVIEW · NOT PUBLISHED
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function PageBody({ page, meta, urls }: { page: Page; meta: IssueMeta; urls: Record<string, string> }) {
  switch (page.kind) {
    case "cover":
      return <Cover meta={meta} photo={page.photo ? urls[page.photo] : undefined} lines={page.lines} count={page.count} />;
    case "intro":
      return (
        <TextPage
          meta={meta}
          no={page.no}
          eyebrow={page.cont ? "INTRO, CONTINUED" : "BEFORE YOU TURN THE PAGE"}
          title={page.cont ? null : `For ${meta.first}.`}
          body={page.body}
        />
      );
    case "letter":
      return <Letter page={page} meta={meta} urls={urls} />;
    case "section":
      return (
        <div className="flex h-full flex-col" style={{ padding: `${cq(0.085)} ${cq(M.pad)}` }}>
          <span className="font-bold" style={{ fontSize: cq(M.eyebrow), letterSpacing: ".22em" }}>
            SECTION
          </span>
          <span
            className="font-black"
            style={{ fontSize: cq(M.sectionNo), lineHeight: 0.84, letterSpacing: "-.06em", marginTop: cq(0.03) }}
          >
            {String(page.index).padStart(2, "0")}
          </span>
          <span
            className="mt-auto font-black break-words"
            style={{ fontSize: cq(M.sectionName), lineHeight: 0.92, letterSpacing: "-.05em" }}
          >
            {page.name}
          </span>
          <span className="font-bold" style={{ fontSize: cq(M.eyebrow), letterSpacing: ".22em", marginTop: cq(0.04) }}>
            {page.letters} {page.letters === 1 ? "LETTER" : "LETTERS"}
          </span>
        </div>
      );
    case "photos":
      return <Photos page={page} meta={meta} urls={urls} />;
    case "blank":
      return (
        <div className="grid h-full place-items-center">
          <span className="font-extrabold text-ink/45" style={{ fontSize: cq(0.05), transform: "rotate(-4deg)", letterSpacing: "-.02em" }}>
            Left blank for the hugs.
          </span>
          <Folio meta={meta} no={page.no} />
        </div>
      );
    case "back":
      return <Back names={page.names} />;
  }
}

function Folio({ meta, no, light = false }: { meta: IssueMeta; no: number; light?: boolean }) {
  return (
    <div
      className={cn("absolute flex justify-between gap-2 font-bold", light ? "text-white/70" : "text-muted")}
      style={{ left: cq(M.pad), right: cq(M.pad), bottom: cq(M.folioBottom), fontSize: cq(M.folio), letterSpacing: ".2em" }}
    >
      <span className="truncate">COVER STORY · {meta.title.toUpperCase()}</span>
      <span>{no}</span>
    </div>
  );
}

function Cover({ meta, photo, lines, count }: { meta: IssueMeta; photo?: string; lines: string | null; count: number }) {
  return (
    <>
      {photo ? (
        <img src={photo} alt="" className="absolute inset-0 size-full object-cover" />
      ) : (
        <>
          <div
            aria-hidden="true"
            className="absolute rounded-full"
            style={{
              left: "-30%",
              top: "-10%",
              width: "130%",
              height: "70%",
              background: "radial-gradient(closest-side, rgba(59,91,255,.7), rgba(59,91,255,0))",
            }}
          />
          <span
            aria-hidden="true"
            className="absolute font-black text-white/10"
            style={{ right: cq(-0.06), bottom: cq(0.12), fontSize: cq(0.95), lineHeight: 0.8, letterSpacing: "-.08em" }}
          >
            {meta.first.slice(0, 1).toUpperCase()}
          </span>
        </>
      )}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[60%]"
        style={{ background: "linear-gradient(rgba(11,16,38,0), rgba(11,16,38,.85))" }}
      />
      <div className="relative flex h-full flex-col text-white" style={{ padding: cq(0.065) }}>
        <div className="font-black" style={{ fontSize: cq(M.coverTitle), lineHeight: 0.86, letterSpacing: "-.06em" }}>
          Cover
          <br />
          Story<span className="text-accent">.</span>
        </div>
        <div className="font-bold text-white/75" style={{ marginTop: cq(0.03), fontSize: cq(M.eyebrow), letterSpacing: ".22em" }}>
          {meta.kicker}
        </div>
        <div className="mt-auto flex flex-col items-start" style={{ gap: cq(0.03) }}>
          {lines && (
            <div className="font-extrabold break-words" style={{ fontSize: cq(M.coverLines), lineHeight: 1.1, letterSpacing: "-.04em" }}>
              {lines}
            </div>
          )}
          <span className="rounded-full bg-accent font-extrabold" style={{ fontSize: cq(M.pill), padding: `${cq(0.012)} ${cq(0.03)}` }}>
            {friendsLine(count)}
          </span>
        </div>
      </div>
    </>
  );
}

function TextPage({
  meta,
  no,
  eyebrow,
  title,
  body,
  children,
}: {
  meta: IssueMeta;
  no: number;
  eyebrow: string;
  title: string | null;
  body: string;
  children?: ReactNode;
}) {
  return (
    <>
      <div className="flex h-full flex-col" style={{ padding: `${cq(0.085)} ${cq(M.pad)} ${cq(0.11)}`, gap: cq(0.03) }}>
        <span className="truncate font-bold text-accent" style={{ fontSize: cq(M.eyebrow), letterSpacing: ".22em" }}>
          {eyebrow}
        </span>
        {title && (
          <span className="font-black break-words" style={{ fontSize: cq(M.name), lineHeight: 0.9, letterSpacing: "-.06em" }}>
            {title}
          </span>
        )}
        <p
          className="m-0 min-h-0 flex-1 overflow-hidden font-medium break-words whitespace-pre-line text-muted"
          style={{ fontSize: cq(M.body), lineHeight: M.bodyLh }}
        >
          {body}
        </p>
        {children}
      </div>
      <Folio meta={meta} no={no} />
    </>
  );
}

export function Polaroid({
  src,
  path,
  tilt,
  style,
  className,
}: {
  src?: string;
  path: string;
  tilt: number;
  style?: CSSProperties;
  className?: string;
}) {
  return (
    <span
      className={cn("block bg-white", className)}
      style={{
        padding: `${cq(M.photoBorder)} ${cq(M.photoBorder)} ${cq(M.photoBorder * 3)}`,
        boxShadow: "0 4px 12px rgba(11,16,38,.18)",
        transform: `rotate(${tilt}deg)`,
        ...style,
      }}
    >
      <span className="relative block aspect-square overflow-hidden" style={{ background: photoTone(path) }}>
        {src && <img src={src} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />}
      </span>
    </span>
  );
}

function Letter({ page, meta, urls }: { page: LetterPage; meta: IssueMeta; urls: Record<string, string> }) {
  const eyebrow = page.cont ? `${page.name.toUpperCase()}, CONTINUED` : `${(page.section ?? "LETTERS").toUpperCase()} · PAGE ${page.no}`;
  return (
    <TextPage meta={meta} no={page.no} eyebrow={eyebrow} title={page.cont ? null : page.name} body={page.body}>
      {page.photos.length > 0 && (
        <div className="flex" style={{ gap: cq(0.04), paddingBottom: cq(0.01) }}>
          {page.photos.map((p, i) => (
            <Polaroid key={p} path={p} src={urls[p]} tilt={PHOTO_TILT[i] ?? 0} style={{ width: cq(0.36) }} />
          ))}
        </div>
      )}
    </TextPage>
  );
}

function Photos({ page, meta, urls }: { page: PhotosPage; meta: IssueMeta; urls: Record<string, string> }) {
  const layout = PHOTO_LAYOUTS[Math.min(3, page.photos.length)] ?? PHOTO_LAYOUTS[1];
  return (
    <>
      <span
        className="absolute truncate font-bold text-accent"
        style={{ left: cq(M.pad), right: cq(M.pad), top: cq(0.07), fontSize: cq(M.eyebrow), letterSpacing: ".22em" }}
      >
        FROM {page.name.toUpperCase()}
      </span>
      {page.photos.slice(0, 3).map((p, i) => (
        <Polaroid
          key={p}
          path={p}
          src={urls[p]}
          tilt={PHOTO_TILT[i] ?? 0}
          className="absolute"
          style={{ left: cq(layout[i].x), top: cq(layout[i].y), width: cq(layout[i].w) }}
        />
      ))}
      <Folio meta={meta} no={page.no} />
    </>
  );
}

function Back({ names }: { names: string[] }) {
  const shown = names.slice(0, NAMES_SHOWN);
  const more = names.length - shown.length;
  return (
    <>
      <div
        aria-hidden="true"
        className="absolute rounded-full"
        style={{
          left: "10%",
          top: "-20%",
          width: "120%",
          height: "70%",
          background: "radial-gradient(closest-side, rgba(59,91,255,.55), rgba(59,91,255,0))",
        }}
      />
      <div className="relative flex h-full flex-col text-white" style={{ padding: `${cq(0.12)} ${cq(M.pad)} ${cq(0.08)}` }}>
        <span className="font-bold text-accent-soft" style={{ fontSize: cq(M.eyebrow), letterSpacing: ".22em" }}>
          MADE WITH LOVE BY
        </span>
        <span className="font-black" style={{ fontSize: cq(0.13), lineHeight: 0.92, letterSpacing: "-.05em", marginTop: cq(0.03) }}>
          {names.length ? madeByLine(names.length) : "All of us."}
        </span>
        {shown.length > 0 && (
          <p className="m-0 font-semibold text-white/70" style={{ fontSize: cq(0.03), lineHeight: 1.6, marginTop: cq(0.05) }}>
            {shown.join(" · ")}
            {more > 0 && ` · and ${more} more`}
          </p>
        )}
        <div className="mt-auto flex flex-col" style={{ gap: cq(0.012) }}>
          <span className="font-black" style={{ fontSize: cq(0.055), letterSpacing: "-.05em" }}>
            Proudly Peculiar<span className="text-accent-soft">.</span>
          </span>
          <span className="font-bold text-white/60" style={{ fontSize: cq(M.folio), letterSpacing: ".2em" }}>
            PROUDLYPECULIAR.ORG
          </span>
        </div>
      </div>
    </>
  );
}
