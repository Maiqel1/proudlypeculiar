import {
  Defs,
  Document,
  Ellipse,
  Font,
  Image as Picture,
  LinearGradient,
  Page as PdfPage,
  pdf,
  RadialGradient,
  Rect,
  Stop,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import type { ReactNode } from "react";
import { ACCENT, ACCENT_SOFT, INK } from "@/lib/palette";
import { slugBase } from "./model";
import { NAMES_SHOWN, PHOTO_LAYOUTS } from "./PageView";
import { M, PHOTO_TILT, friendsLine, madeByLine, pageTone, photoPaths, photoTone, type IssueMeta, type Page } from "./pages";

const W = 419.53;
const H = 595.28;
const MUTED = "#4A5068";
const u = (f: number) => f * W;
const em = (size: number, e: number) => size * e;
const LAYER = { position: "absolute", left: 0, top: 0, right: 0, bottom: 0, overflow: "hidden" } as const;

let registered = false;

function register() {
  if (registered) return;
  registered = true;
  const base = window.location.origin;
  Font.register({
    family: "Montserrat",
    fonts: [500, 700, 800, 900].map((w) => ({ src: `${base}/fonts/montserrat-${w}.woff`, fontWeight: w })),
  });
  Font.registerHyphenationCallback((word) => [word]);
}

async function toJpeg(url: string, max = 1400): Promise<string | null> {
  try {
    const blob = await (await fetch(url)).blob();
    const bmp = await createImageBitmap(blob);
    const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bmp.width * s));
    canvas.height = Math.max(1, Math.round(bmp.height * s));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    return canvas.toDataURL("image/jpeg", 0.86);
  } catch {
    return null;
  }
}

function Glow({ id, cx, cy, rx, ry, opacity }: { id: string; cx: number; cy: number; rx: number; ry: number; opacity: number }) {
  return (
    <View style={LAYER}>
      <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={ACCENT} stopOpacity={opacity} />
            <Stop offset="1" stopColor={ACCENT} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

function Folio({ meta, no }: { meta: IssueMeta; no: number }) {
  const size = u(M.folio);
  return (
    <View
      style={{
        position: "absolute",
        left: u(M.pad),
        right: u(M.pad),
        bottom: u(M.folioBottom),
        flexDirection: "row",
        justifyContent: "space-between",
      }}
    >
      <Text style={{ fontSize: size, fontWeight: 700, letterSpacing: em(size, 0.2), color: MUTED }}>
        COVER STORY · {meta.title.toUpperCase()}
      </Text>
      <Text style={{ fontSize: size, fontWeight: 700, letterSpacing: em(size, 0.2), color: MUTED }}>{no}</Text>
    </View>
  );
}

function Polaroid({ src, path, tilt, width, style }: { src?: string; path: string; tilt: number; width: number; style?: object }) {
  const b = u(M.photoBorder);
  const inner = width - b * 2;
  return (
    <View
      style={{
        width,
        padding: b,
        paddingBottom: b * 3,
        backgroundColor: "#FFFFFF",
        border: "0.6pt solid #E4E7F0",
        transform: `rotate(${tilt}deg)`,
        ...style,
      }}
    >
      {src ? (
        <Picture src={src} style={{ width: inner, height: inner, objectFit: "cover" }} />
      ) : (
        <View style={{ width: inner, height: inner, backgroundColor: photoTone(path) }} />
      )}
    </View>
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
  const eb = u(M.eyebrow);
  const nm = u(M.name);
  const bd = u(M.body);
  return (
    <>
      <View
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: W,
          height: H,
          paddingTop: u(0.085),
          paddingHorizontal: u(M.pad),
          paddingBottom: u(0.11),
        }}
      >
        <Text style={{ fontSize: eb, fontWeight: 700, letterSpacing: em(eb, 0.22), color: ACCENT }}>{eyebrow}</Text>
        {title && (
          <Text style={{ marginTop: u(0.03), fontSize: nm, fontWeight: 900, lineHeight: 0.9, letterSpacing: em(nm, -0.06), color: INK }}>
            {title}
          </Text>
        )}
        <View style={{ marginTop: u(0.03), flexGrow: 1, flexShrink: 1, overflow: "hidden" }}>
          <Text style={{ fontSize: bd, fontWeight: 500, lineHeight: M.bodyLh, color: MUTED }}>{body}</Text>
        </View>
        {children}
      </View>
      <Folio meta={meta} no={no} />
    </>
  );
}

function PageContent({ page, meta, images }: { page: Page; meta: IssueMeta; images: Record<string, string> }) {
  switch (page.kind) {
    case "cover": {
      const photo = page.photo ? images[page.photo] : undefined;
      const t = u(M.coverTitle);
      const eb = u(M.eyebrow);
      const cl = u(M.coverLines);
      const pill = u(M.pill);
      return (
        <>
          <View style={LAYER}>
            {photo ? (
              <Picture src={photo} style={{ width: W, height: H, objectFit: "cover" }} />
            ) : (
              <>
                <Glow id="cover-glow" cx={W * 0.35} cy={H * 0.25} rx={W * 0.65} ry={H * 0.35} opacity={0.7} />
                <Text
                  style={{
                    position: "absolute",
                    right: u(-0.06),
                    bottom: u(0.05),
                    fontSize: u(0.95),
                    fontWeight: 900,
                    color: "#FFFFFF",
                    opacity: 0.1,
                  }}
                >
                  {meta.first.slice(0, 1).toUpperCase()}
                </Text>
              </>
            )}
          </View>
          <View style={LAYER}>
            <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
              <Defs>
                <LinearGradient id="cover-fade" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={INK} stopOpacity={0} />
                  <Stop offset="1" stopColor={INK} stopOpacity={0.85} />
                </LinearGradient>
              </Defs>
              <Rect x={0} y={H * 0.4} width={W} height={H * 0.6} fill="url(#cover-fade)" />
            </Svg>
          </View>
          <View style={{ position: "absolute", left: 0, top: 0, width: W, height: H, padding: u(0.065) }}>
            <Text style={{ fontSize: t, fontWeight: 900, lineHeight: 0.86, letterSpacing: em(t, -0.06), color: "#FFFFFF" }}>
              Cover{"\n"}Story<Text style={{ color: ACCENT }}>.</Text>
            </Text>
            <Text
              style={{ marginTop: u(0.03), fontSize: eb, fontWeight: 700, letterSpacing: em(eb, 0.22), color: "rgba(255,255,255,0.75)" }}
            >
              {meta.kicker}
            </Text>
            <View style={{ marginTop: "auto" }}>
              {page.lines && (
                <Text style={{ fontSize: cl, fontWeight: 800, lineHeight: 1.1, letterSpacing: em(cl, -0.04), color: "#FFFFFF" }}>
                  {page.lines}
                </Text>
              )}
              <View
                style={{
                  marginTop: u(0.03),
                  alignSelf: "flex-start",
                  backgroundColor: ACCENT,
                  borderRadius: 99,
                  paddingVertical: u(0.012),
                  paddingHorizontal: u(0.03),
                }}
              >
                <Text style={{ fontSize: pill, fontWeight: 800, color: "#FFFFFF" }}>{friendsLine(page.count)}</Text>
              </View>
            </View>
          </View>
        </>
      );
    }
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
    case "letter": {
      const eyebrow = page.cont
        ? `${page.name.toUpperCase()}, CONTINUED`
        : `${(page.section ?? "LETTERS").toUpperCase()} · PAGE ${page.no}`;
      return (
        <TextPage meta={meta} no={page.no} eyebrow={eyebrow} title={page.cont ? null : page.name} body={page.body}>
          {page.photos.length > 0 && (
            <View style={{ flexDirection: "row", marginTop: u(0.03), paddingBottom: u(0.01) }}>
              {page.photos.map((p, i) => (
                <Polaroid
                  key={p}
                  path={p}
                  src={images[p]}
                  tilt={PHOTO_TILT[i] ?? 0}
                  width={u(0.36)}
                  style={i > 0 ? { marginLeft: u(0.04) } : undefined}
                />
              ))}
            </View>
          )}
        </TextPage>
      );
    }
    case "section": {
      const eb = u(M.eyebrow);
      const no = u(M.sectionNo);
      const nm = u(M.sectionName);
      return (
        <View
          style={{ position: "absolute", left: 0, top: 0, width: W, height: H, paddingVertical: u(0.085), paddingHorizontal: u(M.pad) }}
        >
          <Text style={{ fontSize: eb, fontWeight: 700, letterSpacing: em(eb, 0.22), color: INK }}>SECTION</Text>
          <Text style={{ marginTop: u(0.03), fontSize: no, fontWeight: 900, lineHeight: 0.84, letterSpacing: em(no, -0.06), color: INK }}>
            {String(page.index).padStart(2, "0")}
          </Text>
          <Text style={{ marginTop: "auto", fontSize: nm, fontWeight: 900, lineHeight: 0.92, letterSpacing: em(nm, -0.05), color: INK }}>
            {page.name}
          </Text>
          <Text style={{ marginTop: u(0.04), fontSize: eb, fontWeight: 700, letterSpacing: em(eb, 0.22), color: INK }}>
            {page.letters} {page.letters === 1 ? "LETTER" : "LETTERS"}
          </Text>
        </View>
      );
    }
    case "photos": {
      const layout = PHOTO_LAYOUTS[Math.min(3, page.photos.length)] ?? PHOTO_LAYOUTS[1];
      const eb = u(M.eyebrow);
      return (
        <>
          <Text
            style={{
              position: "absolute",
              left: u(M.pad),
              top: u(0.07),
              fontSize: eb,
              fontWeight: 700,
              letterSpacing: em(eb, 0.22),
              color: ACCENT,
            }}
          >
            FROM {page.name.toUpperCase()}
          </Text>
          {page.photos.slice(0, 3).map((p, i) => (
            <Polaroid
              key={p}
              path={p}
              src={images[p]}
              tilt={PHOTO_TILT[i] ?? 0}
              width={u(layout[i].w)}
              style={{ position: "absolute", left: u(layout[i].x), top: u(layout[i].y) }}
            />
          ))}
          <Folio meta={meta} no={page.no} />
        </>
      );
    }
    case "blank":
      return (
        <>
          <View style={{ position: "absolute", left: 0, top: 0, width: W, height: H, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: u(0.05), fontWeight: 800, color: INK, opacity: 0.45, transform: "rotate(-4deg)" }}>
              Left blank for the hugs.
            </Text>
          </View>
          <Folio meta={meta} no={page.no} />
        </>
      );
    case "back": {
      const shown = page.names.slice(0, NAMES_SHOWN);
      const more = page.names.length - shown.length;
      const eb = u(M.eyebrow);
      const big = u(0.13);
      const mark = u(0.055);
      return (
        <>
          <Glow id="back-glow" cx={W * 0.7} cy={H * 0.05} rx={W * 0.6} ry={H * 0.35} opacity={0.55} />
          <View
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: W,
              height: H,
              paddingTop: u(0.12),
              paddingHorizontal: u(M.pad),
              paddingBottom: u(0.08),
            }}
          >
            <Text style={{ fontSize: eb, fontWeight: 700, letterSpacing: em(eb, 0.22), color: ACCENT_SOFT }}>MADE WITH LOVE BY</Text>
            <Text
              style={{
                marginTop: u(0.03),
                fontSize: big,
                fontWeight: 900,
                lineHeight: 0.92,
                letterSpacing: em(big, -0.05),
                color: "#FFFFFF",
              }}
            >
              {page.names.length ? madeByLine(page.names.length) : "All of us."}
            </Text>
            {shown.length > 0 && (
              <Text style={{ marginTop: u(0.05), fontSize: u(0.03), fontWeight: 700, lineHeight: 1.6, color: "rgba(255,255,255,0.7)" }}>
                {shown.join(" · ")}
                {more > 0 ? ` · and ${more} more` : ""}
              </Text>
            )}
            <View style={{ marginTop: "auto" }}>
              <Text style={{ fontSize: mark, fontWeight: 900, letterSpacing: em(mark, -0.05), color: "#FFFFFF" }}>
                Proudly Peculiar<Text style={{ color: ACCENT_SOFT }}>.</Text>
              </Text>
              <Text
                style={{
                  marginTop: u(0.012),
                  fontSize: u(M.folio),
                  fontWeight: 700,
                  letterSpacing: em(u(M.folio), 0.2),
                  color: "rgba(255,255,255,0.6)",
                }}
              >
                PROUDLYPECULIAR.ORG
              </Text>
            </View>
          </View>
        </>
      );
    }
  }
}

function Watermark() {
  const size = u(0.045);
  return (
    <View style={{ position: "absolute", left: 0, top: 0, width: W, height: H, alignItems: "center", justifyContent: "center" }}>
      <View
        style={{
          transform: "rotate(-24deg)",
          opacity: 0.55,
          border: `${u(0.008)}pt solid ${ACCENT}`,
          borderRadius: 99,
          paddingVertical: u(0.02),
          paddingHorizontal: u(0.05),
          backgroundColor: "rgba(255,255,255,0.55)",
        }}
      >
        <Text style={{ fontSize: size, fontWeight: 800, letterSpacing: em(size, 0.14), color: ACCENT }}>PREVIEW · NOT PUBLISHED</Text>
      </View>
    </View>
  );
}

function IssueDocument({
  pages,
  meta,
  images,
  watermark,
}: {
  pages: Page[];
  meta: IssueMeta;
  images: Record<string, string>;
  watermark: boolean;
}) {
  return (
    <Document
      title={`Cover Story · ${meta.title}`}
      author="Proudly Peculiar Place"
      creator="proudlypeculiar.org"
      producer="proudlypeculiar.org"
    >
      {pages.map((page) => (
        <PdfPage key={page.no} size={[W, H]} style={{ fontFamily: "Montserrat", backgroundColor: pageTone(page), position: "relative" }}>
          <PageContent page={page} meta={meta} images={images} />
          {watermark && <Watermark />}
        </PdfPage>
      ))}
    </Document>
  );
}

export async function issuePdf(pages: Page[], meta: IssueMeta, urls: Record<string, string>, watermark: boolean): Promise<Blob> {
  register();
  const paths = photoPaths(pages).filter((p) => urls[p]);
  const images: Record<string, string> = {};
  for (let i = 0; i < paths.length; i += 4) {
    await Promise.all(
      paths.slice(i, i + 4).map(async (p) => {
        const data = await toJpeg(urls[p]);
        if (data) images[p] = data;
      }),
    );
  }
  return pdf(<IssueDocument pages={pages} meta={meta} images={images} watermark={watermark} />).toBlob();
}

export function pdfName(meta: IssueMeta, watermark: boolean) {
  return `${slugBase(meta.honoree)}-cover-story${watermark ? "-preview" : ""}.pdf`;
}
