"use client";

import { motion } from "motion/react";
import type { ComponentProps, CSSProperties, ReactNode, Ref } from "react";
import { refKey } from "@/features/photos/store";
import { cn } from "@/lib/cn";
import { pop } from "@/lib/motion";
import { coverRect } from "./fit";
import type { BoardData, SlotFill } from "./model";
import { CANVAS_H, CANVAS_W, templateById, type Slot } from "./templates";

const pctX = (n: number) => `${(n / CANVAS_W) * 100}%`;
const pctY = (n: number) => `${(n / CANVAS_H) * 100}%`;
const cq = (n: number) => `${(n / CANVAS_W) * 100}cqw`;

const DEMO = [
  "linear-gradient(160deg,#7FA0FF,#D3DCFF)",
  "linear-gradient(160deg,#FFD84D,#FFB4DC)",
  "linear-gradient(160deg,#4FD9A0,#D7F7EA)",
  "linear-gradient(160deg,#FF7AC6,#FFE3F2)",
  "linear-gradient(160deg,#0B1026,#3B5BFF)",
  "linear-gradient(160deg,#9FD3FF,#F6F7FB)",
];

export function FillImage({ fill, slot, url, animate }: { fill: SlotFill; slot: Slot; url?: string; animate?: boolean }) {
  const r = coverRect(slot.w, slot.h, fill.pw, fill.ph, fill);
  const style: CSSProperties = {
    left: `${(r.x / slot.w) * 100}%`,
    top: `${(r.y / slot.h) * 100}%`,
    width: `${(r.w / slot.w) * 100}%`,
    height: `${(r.h / slot.h) * 100}%`,
  };
  const img = url ? (
    <img src={url} alt="" draggable={false} className="absolute max-w-none select-none" style={style} />
  ) : (
    <span className="absolute inset-0 bg-haze" />
  );
  if (!animate) return <div className="absolute inset-0">{img}</div>;
  return (
    <motion.div
      key={refKey(fill.photo)}
      className="absolute inset-0"
      initial={{ y: "60%", scale: 0.6, rotate: -12 }}
      animate={{ y: 0, scale: 1, rotate: 0 }}
      transition={pop}
    >
      {img}
    </motion.div>
  );
}

type SlotFrameProps = Omit<ComponentProps<"div">, "children" | "slot"> & {
  slot: Slot;
  children: ReactNode;
  innerClassName?: string;
  outer?: ReactNode;
};

export function SlotFrame({ slot, children, className, innerClassName, outer, style, ...rest }: SlotFrameProps) {
  const f = slot.frame ?? 0;
  return (
    <div
      {...rest}
      className={cn("absolute", className)}
      style={{
        ...style,
        left: pctX(slot.x - f),
        top: pctY(slot.y - f),
        width: pctX(slot.w + f * 2),
        height: pctY(slot.h + f * 3.2),
        transform: slot.rotate ? `rotate(${slot.rotate}deg)` : undefined,
        background: f ? "#FFFFFF" : undefined,
        boxShadow: f ? "0 1.2cqw 3cqw rgba(11,16,38,.18)" : undefined,
      }}
    >
      <div
        className={cn("absolute overflow-hidden", slot.shape === "circle" && "rounded-full", innerClassName)}
        style={{
          left: `${(f / (slot.w + f * 2)) * 100}%`,
          top: `${(f / (slot.h + f * 3.2)) * 100}%`,
          width: `${(slot.w / (slot.w + f * 2)) * 100}%`,
          height: `${(slot.h / (slot.h + f * 3.2)) * 100}%`,
        }}
      >
        {children}
      </div>
      {f > 0 && (
        <span
          aria-hidden="true"
          className="absolute left-1/2 h-[3.4cqw] w-[32%] -translate-x-1/2 rotate-2 bg-white/80 shadow-[0_1px_2px_rgba(11,16,38,.12)]"
          style={{ top: "-1.6cqw" }}
        />
      )}
      {outer}
    </div>
  );
}

type BoardViewProps = {
  data: BoardData;
  year: number;
  urls?: Record<string, string>;
  demo?: boolean;
  className?: string;
  renderSlot?: (slot: Slot, index: number) => ReactNode;
  onQuote?: () => void;
  onTitle?: () => void;
  shadow?: boolean;
  ref?: Ref<HTMLDivElement>;
};

export function BoardView({ data, year, urls = {}, demo, className, renderSlot, onQuote, onTitle, shadow = true, ref }: BoardViewProps) {
  const t = templateById(data.templateId);
  const q = t.quote;
  const tb = t.title;
  const quote = data.quote.trim();
  const QuoteTag = onQuote ? "button" : "div";
  const TitleTag = onTitle ? "button" : "div";

  return (
    <div
      ref={ref}
      className={cn("relative aspect-[9/16] w-full overflow-hidden select-none", shadow && "shadow-[0_20px_44px_rgba(0,0,0,.35)]", className)}
      style={{ containerType: "inline-size", background: t.background }}
    >
      {t.slots.map((s, i) => {
        if (renderSlot) return renderSlot(s, i);
        const fill = data.fills[s.id];
        return (
          <SlotFrame key={s.id} slot={s}>
            {demo ? (
              <span className="absolute inset-0" style={{ backgroundImage: DEMO[i % DEMO.length] }} />
            ) : fill ? (
              <FillImage fill={fill} slot={s} url={urls[refKey(fill.photo)]} />
            ) : (
              <span className="absolute inset-0 bg-[#E4EAFF]" />
            )}
          </SlotFrame>
        );
      })}

      <QuoteTag
        type={onQuote ? "button" : undefined}
        onClick={onQuote}
        aria-label={onQuote ? "Edit your word of the year" : undefined}
        className="absolute flex flex-col items-center justify-center rounded-full bg-ink text-center text-white"
        style={{
          left: pctX(q.cx - q.r),
          top: pctY(q.cy - q.r),
          width: pctX(q.r * 2),
          height: pctY(q.r * 2),
          border: `${cq(Math.max(8, q.r * 0.066))} solid #fff`,
        }}
      >
        {quote ? (
          <span className="font-black tracking-[-0.05em]" style={{ fontSize: cq(Math.min(q.r * 0.42, (q.r * 1.6) / Math.max(1, quote.length * 0.58))) }}>
            {quote}
          </span>
        ) : onQuote ? (
          <span className="font-black tracking-[-0.05em] text-white/40" style={{ fontSize: cq(q.r * 0.24) }}>
            Your word
          </span>
        ) : null}
        <span className="font-bold tracking-[0.16em] text-white/60" style={{ fontSize: cq(q.r * 0.085), marginTop: quote ? cq(q.r * 0.06) : 0 }}>
          WORD OF {year}
        </span>
      </QuoteTag>

      <TitleTag
        type={onTitle ? "button" : undefined}
        onClick={onTitle}
        aria-label={onTitle ? "Edit your title" : undefined}
        className={cn("absolute flex flex-col justify-center text-ink", tb.align === "center" ? "items-center text-center" : "items-start text-left")}
        style={{ left: pctX(tb.x), top: pctY(tb.y), width: pctX(tb.w), height: pctY(tb.h), paddingLeft: tb.align === "left" ? cq(16) : 0 }}
      >
        <span className="leading-none font-black tracking-[-0.05em] whitespace-nowrap" style={{ fontSize: cq(Math.min(tb.size, (tb.w * 0.8) / Math.max(1, (data.title || `My ${year}`).length * 0.6))) }}>
          {data.title.trim() || `My ${year}`}
        </span>
        {t.credit && (
          <span className="font-semibold text-muted" style={{ fontSize: cq(26), marginTop: cq(8) }}>
            {t.credit}
          </span>
        )}
      </TitleTag>
    </div>
  );
}
