import { photoBlob, type PhotoRef } from "@/features/photos/store";
import { makeCanvas } from "@/lib/images";
import { coverRect } from "./fit";
import type { BoardData } from "./model";
import { CANVAS_H, CANVAS_W, templateById, type Slot } from "./templates";

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export type RenderOptions = {
  year: number;
  fontFamily: string;
  scale?: number;
  watermark?: boolean;
  loadImage: (ref: PhotoRef) => Promise<ImageBitmap | null>;
};

const INK = "#0B1026";
const EMPTY = "#E4EAFF";

function font(ctx: Ctx, weight: number, size: number, family: string, spacing = 0) {
  ctx.font = `${weight} ${size}px ${family}`;
  if ("letterSpacing" in ctx) (ctx as { letterSpacing: string }).letterSpacing = `${spacing}px`;
}

function slotPath(ctx: Ctx, s: Slot) {
  ctx.beginPath();
  if (s.shape === "circle") ctx.arc(0, 0, Math.min(s.w, s.h) / 2, 0, Math.PI * 2);
  else ctx.rect(-s.w / 2, -s.h / 2, s.w, s.h);
}

function fitText(ctx: Ctx, text: string, maxW: number, start: number, min: number, weight: number, family: string, spacingEm: number) {
  let size = start;
  for (; size > min; size -= 2) {
    font(ctx, weight, size, family, size * spacingEm);
    if (ctx.measureText(text).width <= maxW) break;
  }
  return size;
}

function drawSeal(ctx: Ctx, cx: number, cy: number, r: number, family: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineWidth = r * 0.035;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = r * 0.022;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2);
  ctx.stroke();
  font(ctx, 900, r * 0.5, family, -r * 0.02);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("pp", 0, r * 0.03);
  const label = "PROUDLYPECULIAR.ORG • ";
  font(ctx, 800, r * 0.17, family, 0);
  const ring = r * 0.8;
  const step = (Math.PI * 2) / label.length;
  for (let i = 0; i < label.length; i++) {
    ctx.save();
    ctx.rotate(-Math.PI / 2 + i * step);
    ctx.translate(ring, 0);
    ctx.rotate(Math.PI / 2);
    ctx.fillText(label[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

export async function renderBoard(data: BoardData, opts: RenderOptions) {
  const t = templateById(data.templateId);
  const scale = opts.scale ?? 1;
  const canvas = makeCanvas(Math.round(CANVAS_W * scale), Math.round(CANVAS_H * scale), typeof document !== "undefined");
  const ctx = canvas.getContext("2d") as Ctx | null;
  if (!ctx) throw new Error("no canvas");
  ctx.scale(scale, scale);
  ctx.imageSmoothingQuality = "high";
  const family = opts.fontFamily;

  ctx.fillStyle = t.background;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  const bitmaps = new Map<string, ImageBitmap | null>();
  await Promise.all(
    Object.values(data.fills).map(async (f) => {
      const key = `${f.photo.kind}:${f.photo.id}`;
      if (!bitmaps.has(key)) bitmaps.set(key, await opts.loadImage(f.photo).catch(() => null));
    }),
  );

  for (const s of t.slots) {
    ctx.save();
    ctx.translate(s.x + s.w / 2, s.y + s.h / 2);
    if (s.rotate) ctx.rotate((s.rotate * Math.PI) / 180);
    if (s.frame) {
      ctx.save();
      ctx.shadowColor = "rgba(11,16,38,0.18)";
      ctx.shadowBlur = 36;
      ctx.shadowOffsetY = 14;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(-s.w / 2 - s.frame, -s.h / 2 - s.frame, s.w + s.frame * 2, s.h + s.frame * 3.2);
      ctx.restore();
    }
    slotPath(ctx, s);
    ctx.save();
    ctx.clip();
    const fill = data.fills[s.id];
    const bmp = fill ? bitmaps.get(`${fill.photo.kind}:${fill.photo.id}`) : null;
    if (fill && bmp) {
      const r = coverRect(s.w, s.h, bmp.width, bmp.height, fill);
      ctx.drawImage(bmp, -s.w / 2 + r.x, -s.h / 2 + r.y, r.w, r.h);
    } else {
      ctx.fillStyle = EMPTY;
      ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
    }
    ctx.restore();
    if (s.frame) {
      ctx.fillStyle = "rgba(255,255,255,0.78)";
      ctx.save();
      ctx.translate(0, -s.h / 2 - s.frame);
      ctx.rotate(0.04);
      ctx.fillRect(-s.w * 0.16, -18, s.w * 0.32, 36);
      ctx.restore();
    }
    ctx.restore();
  }

  const q = t.quote;
  const border = Math.max(8, q.r * 0.066);
  ctx.beginPath();
  ctx.arc(q.cx, q.cy, q.r, 0, Math.PI * 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(q.cx, q.cy, q.r - border, 0, Math.PI * 2);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#FFFFFF";
  if (data.quote.trim()) {
    const size = fitText(ctx, data.quote.trim(), q.r * 1.6, q.r * 0.42, q.r * 0.16, 900, family, -0.05);
    font(ctx, 900, size, family, -size * 0.05);
    ctx.fillText(data.quote.trim(), q.cx, q.cy - q.r * 0.06);
  }
  font(ctx, 700, q.r * 0.085, family, q.r * 0.085 * 0.16);
  ctx.fillStyle = "rgba(255,255,255,0.62)";
  ctx.fillText(`WORD OF ${opts.year}`, q.cx, q.cy + q.r * (data.quote.trim() ? 0.3 : 0));

  const tb = t.title;
  const sealR = opts.watermark === false ? 0 : Math.min(58, tb.h * 0.36);
  const sealSpace = sealR ? sealR * 2 + 24 : 0;
  const textW = tb.w - (tb.align === "center" ? sealSpace * 2 : sealSpace) - 16;
  ctx.fillStyle = INK;
  ctx.textBaseline = "alphabetic";
  const title = data.title.trim() || `My ${opts.year}`;
  const tSize = fitText(ctx, title, textW, tb.size, 28, 900, family, -0.05);
  font(ctx, 900, tSize, family, -tSize * 0.05);
  const credit = t.credit;
  const block = tSize * 0.82 + (credit ? 34 : 0);
  const top = tb.y + (tb.h - block) / 2 + tSize * 0.78;
  if (tb.align === "center") {
    ctx.textAlign = "center";
    ctx.fillText(title, tb.x + tb.w / 2, top);
  } else {
    ctx.textAlign = "left";
    ctx.fillText(title, tb.x + 16, top);
  }
  if (credit) {
    font(ctx, 600, 26, family, 0);
    ctx.fillStyle = "#4A5068";
    ctx.fillText(credit, tb.align === "center" ? tb.x + tb.w / 2 : tb.x + 18, top + 40);
  }
  if (sealR) drawSeal(ctx, tb.x + tb.w - sealR - 12, tb.y + tb.h / 2, sealR, family);

  return canvas;
}

export function pageFontFamily() {
  const v = getComputedStyle(document.documentElement).getPropertyValue("--font-montserrat").trim();
  return v || "Montserrat, sans-serif";
}

export async function boardCanvas(data: BoardData, year: number, scale = 1) {
  const fontFamily = pageFontFamily();
  await document.fonts.load(`900 80px ${fontFamily}`).catch(() => undefined);
  return renderBoard(data, {
    year,
    fontFamily,
    scale,
    loadImage: async (ref) => {
      const blob = await photoBlob(ref);
      return blob ? createImageBitmap(blob) : null;
    },
  });
}
