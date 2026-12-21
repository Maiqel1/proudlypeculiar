import type MatterJs from "matter-js";

type Matter = typeof MatterJs;
type Body = MatterJs.Body;
type Pt = { x: number; y: number };

export type JarItem = { id: string; color: string };
export type Lifted = { x: number; y: number; angle: number; width: number };

export const JAR_W = 200;
export const JAR_H = 240;
export const JAR_BODY =
  "M62 62 C34 70 26 92 26 120 L26 200 C26 222 42 232 64 232 L136 232 C158 232 174 222 174 200 L174 120 C174 92 166 70 138 62 Z";
export const JAR_MOUTH: Pt = { x: 100, y: 60 };
export const NOTE_W = 24;

const NOTE_H = 15;
const FLOOR = 229.5;
const STEP = 1000 / 60;
const LIVE_MAX = 30;
const LIVE_AREA = 550;
const PILE_AREA = 220;
const ROOM = 20000;
const INNER_W = 143;
const TIERS = [1, 0.88, 0.77, 0.68, 0.6, 0.53, 0.47, 0.42];
const INK = "#0B1026";

const LEFT: Pt[] = [
  { x: 62, y: 64 },
  { x: 36, y: 84 },
  { x: 28.5, y: 120 },
  { x: 28.5, y: 198 },
  { x: 37, y: 222 },
  { x: 64, y: 230 },
];

export function noteScale(n: number) {
  const live = Math.min(n, LIVE_MAX);
  const area = live * LIVE_AREA + (n - live) * PILE_AREA;
  const cap = Math.min(0.8, 0.55 + n / 1200) * ROOM;
  return TIERS.find((s) => area * s * s <= cap) ?? TIERS[TIERS.length - 1];
}

function leftAt(y: number) {
  if (y <= LEFT[0].y) return LEFT[0].x;
  for (let i = 0; i < LEFT.length - 1; i++) {
    const a = LEFT[i];
    const b = LEFT[i + 1];
    if (y <= b.y) return a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x);
  }
  return LEFT[LEFT.length - 1].x;
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function segment(M: Matter, a: Pt, b: Pt, t = 30): Body {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  let nx = -dy / len;
  let ny = dx / len;
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  if (Math.hypot(mx + nx - 100, my + ny - 150) < Math.hypot(mx - 100, my - 150)) {
    nx = -nx;
    ny = -ny;
  }
  return M.Bodies.rectangle(mx + (nx * t) / 2, my + (ny * t) / 2, len + 6, t, { isStatic: true, angle: Math.atan2(dy, dx) });
}

function walls(M: Matter): Body[] {
  const L = LEFT.slice(0, 4).reverse();
  const corner = [{ x: 28.5, y: 198 }, LEFT[4], LEFT[5]];
  const mirror = (p: Pt) => ({ x: JAR_W - p.x, y: p.y });
  const out: Body[] = [];
  for (const path of [L, L.map(mirror), corner, corner.map(mirror)]) {
    for (let i = 0; i < path.length - 1; i++) out.push(segment(M, path[i], path[i + 1]));
  }
  out.push(M.Bodies.rectangle(100, 58 - 15, 120, 30, { isStatic: true }));
  return out;
}

function drawNote(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, color: string, s: number) {
  const w = NOTE_W * s;
  const h = NOTE_H * s;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 2 * s);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 1.3 * Math.max(0.65, s);
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.05 * Math.max(0.65, s);
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2);
  ctx.lineTo(0, h * 0.08);
  ctx.lineTo(w / 2, -h / 2);
  ctx.stroke();
  ctx.restore();
}

function pileSlots(s: number, limit: number): Pt[] {
  const w = NOTE_W * s;
  const h = NOTE_H * s;
  const dx = 21 * s;
  const dy = 10.5 * s;
  const out: Pt[] = [];
  for (let row = 0; ; row++) {
    const y = FLOOR - h / 2 - row * dy;
    if (y - h / 2 < limit) break;
    const l = Math.max(leftAt(y - h / 2), leftAt(y + h * 0.3)) + w / 2;
    const span = JAR_W - 2 * l;
    if (span < 0) continue;
    const count = Math.floor(span / dx) + 1;
    const start = (JAR_W - (count - 1) * dx) / 2;
    const odd = row % 2 === 1 && count > 1;
    for (let i = 0; i < (odd ? count - 1 : count); i++) out.push({ x: start + i * dx + (odd ? dx / 2 : 0), y });
  }
  return out;
}

export type JarSim = {
  sync: (items: JarItem[]) => void;
  drop: (item: JarItem) => void;
  lift: (id: string) => Lifted | null;
  shake: () => void;
  noteWidth: () => number;
  destroy: () => void;
};

export function createJarSim(M: Matter, canvas: HTMLCanvasElement, reduced: boolean): JarSim {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  const engine = M.Engine.create({ enableSleeping: true });
  engine.gravity.y = 1;
  M.Composite.add(engine.world, walls(M));
  const floor = M.Bodies.rectangle(100, FLOOR + 20, 220, 40, { isStatic: true });
  M.Composite.add(engine.world, floor);
  const clip = new Path2D(JAR_BODY);
  const bodies = new Map<string, Body>();
  const colorOf = new Map<Body, string>();
  const entered = new Map<string, number>();
  let seq = 0;
  let baked: JarItem[] = [];
  let bakedKey = "";
  let placed = false;
  let size = 1;
  let pile: HTMLCanvasElement | null = null;
  let pileTop = FLOOR;
  let scale = 1;
  let raf = 0;
  let running = false;
  let visible = true;
  let last = 0;
  let acc = 0;
  let quietFrames = 0;

  function addBody(item: JarItem, x: number, y: number, angle: number) {
    const b = M.Bodies.rectangle(x, y, NOTE_W * size, NOTE_H * size, {
      chamfer: { radius: 2 * size },
      restitution: 0.12,
      friction: 0.55,
      frictionAir: 0.015,
      density: 0.002,
      angle,
      sleepThreshold: 45,
    });
    bodies.set(item.id, b);
    colorOf.set(b, item.color);
    entered.set(item.id, ++seq);
    M.Composite.add(engine.world, b);
    return b;
  }

  function removeBody(id: string) {
    const b = bodies.get(id);
    if (!b) return;
    M.Composite.remove(engine.world, b);
    bodies.delete(id);
    colorOf.delete(b);
  }

  function pileLimit() {
    const live = baked.length > 0 ? LIVE_MAX : bodies.size;
    return Math.min(FLOOR - NOTE_H * size, 70 + (live * LIVE_AREA * size * size) / INNER_W);
  }

  function buildPile() {
    pile = null;
    pileTop = FLOOR;
    const n = baked.length;
    if (n > 0) {
      const slots = pileSlots(size, pileLimit());
      const shown = Math.min(n, slots.length);
      const oldestFirst = baked.slice().reverse();
      const c = document.createElement("canvas");
      c.width = Math.round(JAR_W * scale);
      c.height = Math.round(JAR_H * scale);
      const p = c.getContext("2d");
      if (p && shown > 0) {
        p.scale(scale, scale);
        p.clip(clip);
        const r = rng(n * 31 + 7);
        for (let i = 0; i < shown; i++) {
          const item = shown === n ? oldestFirst[i] : oldestFirst[Math.floor((i * n) / shown)];
          const slot = slots[i];
          drawNote(p, slot.x + (r() - 0.5) * 5 * size, slot.y + (r() - 0.5) * 2.5 * size, (r() - 0.5) * 0.7, item.color, size);
        }
        pile = c;
        pileTop = slots[shown - 1].y;
      }
    }
    M.Body.setPosition(floor, { x: 100, y: pileTop + 20 });
  }

  function draw() {
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.save();
    ctx.clip(clip);
    if (pile) ctx.drawImage(pile, 0, 0, JAR_W, JAR_H);
    for (const b of bodies.values()) drawNote(ctx, b.position.x, b.position.y, b.angle, colorOf.get(b) ?? "#FFF8EA", size);
    ctx.restore();
  }

  function settle(steps = 240) {
    for (let i = 0; i < steps; i++) M.Engine.update(engine, STEP);
  }

  function tick(now: number) {
    const dt = last ? Math.min(50, now - last) : STEP;
    last = now;
    acc += dt;
    while (acc >= STEP) {
      M.Engine.update(engine, STEP);
      acc -= STEP;
    }
    draw();
    let quiet = true;
    for (const b of bodies.values()) if (!b.isSleeping) quiet = false;
    quietFrames = quiet ? quietFrames + 1 : 0;
    if (quietFrames > 20 || !visible) {
      running = false;
      last = 0;
      acc = 0;
      return;
    }
    raf = requestAnimationFrame(tick);
  }

  function wake(all = false) {
    quietFrames = 0;
    if (all) for (const b of bodies.values()) M.Sleeping.set(b, false);
    if (reduced) {
      settle();
      draw();
      return;
    }
    if (running || !visible) return;
    running = true;
    raf = requestAnimationFrame(tick);
  }

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth;
    if (!w) return;
    scale = (w * dpr) / JAR_W;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round((w * dpr * JAR_H) / JAR_W);
    buildPile();
    draw();
  }

  function placeGrid(items: JarItem[]) {
    const r = rng(items.length + 11);
    const gap = 27 * size;
    const cols = Math.max(1, Math.floor(118 / gap));
    const rowH = 17 * size;
    items.forEach((item, i) => {
      const row = Math.floor(i / cols);
      const col = i % cols;
      const x = 100 - ((cols - 1) * gap) / 2 + col * gap + (row % 2 ? gap / 2 : 0) + (r() - 0.5) * 6 * size;
      addBody(item, Math.min(162, Math.max(38, x)), pileTop - 10 * size - row * rowH, (r() - 0.5) * 1.1);
    });
  }

  function sync(items: JarItem[]) {
    const present = new Map(items.map((i) => [i.id, i]));
    const nextSize = noteScale(items.length);
    if (nextSize !== size) {
      const k = nextSize / size;
      for (const b of bodies.values()) M.Body.scale(b, k, k);
      size = nextSize;
    }
    for (const id of [...bodies.keys()]) if (!present.has(id)) removeBody(id);
    for (const [id, b] of bodies) colorOf.set(b, present.get(id)?.color ?? "#FFF8EA");
    const bakedIds = new Set(baked.map((i) => i.id));
    const fresh = items.filter((i) => !bodies.has(i.id) && !bakedIds.has(i.id));
    let nextBaked = items.filter((i) => bakedIds.has(i.id));

    if (!placed && fresh.length > 0) {
      placed = true;
      const live = fresh.slice(0, LIVE_MAX);
      nextBaked = fresh.slice(LIVE_MAX);
      baked = nextBaked;
      bakedKey = `${size}|${baked.map((i) => i.id + i.color).join(",")}`;
      buildPile();
      placeGrid(live.slice().reverse());
      settle(320);
    } else {
      const r = Math.random;
      fresh.forEach((item, k) => {
        const b = addBody(item, 100 + (r() - 0.5) * 30, 76 - k * 12 * size, (r() - 0.5) * 1.2);
        M.Body.setVelocity(b, { x: (r() - 0.5) * 1.2, y: 2 });
      });
    }

    if (bodies.size > LIVE_MAX) {
      const oldest = [...bodies.keys()].sort((a, b) => (entered.get(a) ?? 0) - (entered.get(b) ?? 0));
      const spill = new Set(oldest.slice(0, bodies.size - LIVE_MAX));
      for (const id of spill) removeBody(id);
      const keep = new Set(nextBaked.map((i) => i.id));
      nextBaked = items.filter((i) => spill.has(i.id) || keep.has(i.id));
    }

    baked = nextBaked;
    const key = `${size}|${baked.map((i) => i.id + i.color).join(",")}`;
    if (key !== bakedKey) {
      bakedKey = key;
      buildPile();
    }
    if (!placed) {
      draw();
      return;
    }
    draw();
    wake(true);
  }

  function drop(item: JarItem) {
    if (bodies.has(item.id)) return;
    placed = true;
    baked = baked.filter((i) => i.id !== item.id);
    const r = Math.random;
    const b = addBody(item, 100 + (r() - 0.5) * 16, 74, (r() - 0.5) * 1.2);
    M.Body.setVelocity(b, { x: (r() - 0.5) * 1.2, y: 3.2 });
    M.Body.setAngularVelocity(b, (r() - 0.5) * 0.25);
    wake();
  }

  function lift(id: string): Lifted | null {
    const b = bodies.get(id);
    if (!b) return null;
    const out = { x: b.position.x, y: b.position.y, angle: b.angle, width: NOTE_W * size };
    removeBody(id);
    wake(true);
    return out;
  }

  function shake() {
    if (reduced) return;
    const r = Math.random;
    for (const b of bodies.values()) {
      M.Sleeping.set(b, false);
      M.Body.setVelocity(b, { x: (r() - 0.5) * 5, y: -3 - r() * 2.6 });
      M.Body.setAngularVelocity(b, (r() - 0.5) * 0.4);
    }
    wake();
  }

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && document.visibilityState === "visible";
    if (visible) wake();
  });
  io.observe(canvas);
  const onVis = () => {
    visible = document.visibilityState === "visible";
    if (visible) wake();
  };
  document.addEventListener("visibilitychange", onVis);
  const ro = new ResizeObserver(() => resize());
  ro.observe(canvas);
  resize();

  return {
    sync,
    drop,
    lift,
    shake,
    noteWidth: () => NOTE_W * size,
    destroy() {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      M.Engine.clear(engine);
    },
  };
}
