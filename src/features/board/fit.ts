export type Fill = { scale: number; x: number; y: number };

export const MAX_SCALE = 4;

function overflow(slotW: number, slotH: number, imgW: number, imgH: number, scale: number) {
  const base = Math.max(slotW / imgW, slotH / imgH) * scale;
  const w = imgW * base;
  const h = imgH * base;
  return { w, h, mx: (w - slotW) / 2 / slotW, my: (h - slotH) / 2 / slotH };
}

export function clampFill(slotW: number, slotH: number, imgW: number, imgH: number, fill: Fill): Fill {
  const scale = Math.min(MAX_SCALE, Math.max(1, fill.scale));
  const { mx, my } = overflow(slotW, slotH, imgW, imgH, scale);
  return {
    scale,
    x: Math.min(mx, Math.max(-mx, fill.x)) + 0,
    y: Math.min(my, Math.max(-my, fill.y)) + 0,
  };
}

export function coverRect(slotW: number, slotH: number, imgW: number, imgH: number, fill: Fill) {
  const f = clampFill(slotW, slotH, imgW, imgH, fill);
  const { w, h } = overflow(slotW, slotH, imgW, imgH, f.scale);
  return {
    x: (slotW - w) / 2 + f.x * slotW,
    y: (slotH - h) / 2 + f.y * slotH,
    w,
    h,
  };
}
