"use client";

import { motion, useAnimate, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/cn";
import { pop } from "@/lib/motion";
import { useSvgIds } from "@/lib/svg";
import { createJarSim, JAR_BODY, type JarSim } from "./physics";

export function useJarSim(canvas: RefObject<HTMLCanvasElement | null>) {
  const reduced = useReducedMotion() ?? false;
  const sim = useRef<JarSim | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    let made: JarSim | null = null;
    import("matter-js").then((mod) => {
      if (!alive || !canvas.current) return;
      made = createJarSim(mod.default, canvas.current, reduced);
      sim.current = made;
      setReady(true);
    });
    return () => {
      alive = false;
      made?.destroy();
      sim.current = null;
      setReady(false);
    };
  }, [canvas, reduced]);
  return { sim, ready, reduced };
}

const FIREFLIES = [
  { left: "6%", top: "28%", delay: "0s" },
  { left: "90%", top: "20%", delay: "-2s" },
  { left: "84%", top: "62%", delay: "-4s" },
  { left: "2%", top: "66%", delay: "-1s" },
];

const fireflyBg = "radial-gradient(circle, #FFE58A 0 22%, rgba(255,216,77,.55) 38%, rgba(255,216,77,0) 70%)";

type JarStageProps = {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  boxRef?: RefObject<HTMLButtonElement | null>;
  count: number;
  year: number;
  lidOpen: boolean;
  wobble: number;
  plus: number;
  onTap?: () => void;
  tapLabel?: string;
  children?: ReactNode;
  className?: string;
};

export function JarStage({ canvasRef, boxRef, count, year, lidOpen, wobble, plus, onTap, tapLabel, children, className }: JarStageProps) {
  const id = useSvgIds();
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const lit = count > 0;

  useEffect(() => {
    if (!wobble || !scope.current) return;
    animate(scope.current, { rotate: [0, -2.5, 2, -1, 0], scaleY: [1, 0.97, 1.01, 1, 1] }, { duration: 0.7, ease: "easeInOut" });
  }, [wobble, animate, scope]);
  const level = lit ? 0.6 + Math.min(1, count / 120) * 0.4 : 0.12;
  const outline = lit ? "#0B1026" : "#8FA4FF";

  return (
    <div className={cn("relative grid place-items-center", className)}>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute top-[56%] left-1/2 size-[118%] -translate-x-1/2 -translate-y-1/2"
        animate={{
          opacity: wobble ? [level, Math.min(1, level + 0.35), level] : level,
        }}
        transition={{ duration: 1.1 }}
        key={`glow-${wobble}`}
      >
        <div
          className="size-full rounded-full motion-safe:animate-breathe"
          style={{
            background: "radial-gradient(circle, rgba(255,226,140,.75), rgba(59,91,255,.38) 45%, rgba(59,91,255,0) 70%)",
          }}
        />
      </motion.div>
      {FIREFLIES.map((f) => (
        <span
          key={f.left}
          aria-hidden="true"
          className="pointer-events-none absolute size-5 motion-safe:animate-fly"
          style={{
            left: f.left,
            top: f.top,
            animationDelay: f.delay,
            background: fireflyBg,
          }}
        />
      ))}

      <div ref={scope} className="relative w-full origin-bottom">
        <motion.button
          ref={boxRef}
          type="button"
          onClick={onTap}
          aria-label={tapLabel}
          disabled={!onTap}
          className="relative block aspect-[200/240] w-full origin-bottom cursor-pointer disabled:cursor-default"
          whileTap={onTap ? { scaleY: 0.96, scaleX: 1.02 } : undefined}
          transition={pop}
        >
          <svg viewBox="0 0 200 240" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
            <defs>
              <radialGradient id={id("lamp")} cx="50%" cy="70%" r="60%">
                <stop offset="0" stopColor="#FFF6C8" />
                <stop offset=".6" stopColor="#E6F4FF" />
                <stop offset="1" stopColor="#BFE3FF" />
              </radialGradient>
            </defs>
            <ellipse cx="100" cy="236" rx="76" ry="6" fill="#000" opacity=".3" />
            <path d={JAR_BODY} fill={lit ? `url(#${id("lamp")})` : "rgba(143,164,255,.12)"} opacity={lit ? 0.95 : 1} />
          </svg>
          <canvas ref={canvasRef} className="absolute inset-0 size-full" aria-hidden="true" />
          {!lit && (
            <span
              aria-hidden="true"
              className="absolute top-[62%] left-[46%] size-6 motion-safe:animate-breathe"
              style={{ background: fireflyBg }}
            />
          )}
          <svg viewBox="0 0 200 240" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
            <defs>
              <pattern id={id("ging")} width="10" height="10" patternUnits="userSpaceOnUse">
                <rect width="10" height="10" fill="#fff" />
                <rect width="10" height="5" fill="#3B5BFF" opacity=".55" />
                <rect width="5" height="10" fill="#3B5BFF" opacity=".55" />
              </pattern>
            </defs>
            <path d={JAR_BODY} fill="none" stroke={outline} strokeWidth="3.5" strokeLinejoin="round" />
            <path d="M40 104 Q36 140 40 186" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity={lit ? 0.85 : 0.35} />
            <path d="M50 84 Q47 89 47 95" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity={lit ? 0.85 : 0.35} />
            <rect x="58" y="46" width="84" height="18" rx="4" fill={lit ? "#CFE8FF" : "#1a2150"} stroke={outline} strokeWidth="3" />
            <motion.g
              initial={false}
              animate={lidOpen ? { x: 34, y: -50, rotate: 18 } : { x: 0, y: 0, rotate: 0 }}
              transition={lidOpen ? pop : { type: "spring", stiffness: 380, damping: 14 }}
              style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
            >
              <path
                d="M44 32 Q100 14 156 32 L164 54 Q154 62 144 57 Q130 65 116 57 Q100 66 84 57 Q70 65 56 57 Q46 62 36 54 Z"
                fill={`url(#${id("ging")})`}
                stroke={outline}
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path d="M52 52 Q100 62 148 52" fill="none" stroke="#C99A62" strokeWidth="4" strokeLinecap="round" />
            </motion.g>
            <path d="M148 64 Q160 70 162 78" fill="none" stroke="#C99A62" strokeWidth="2" />
            <g transform="translate(150 76) rotate(14)">
              <path d="M4 0 H30 L36 8 V40 H-2 V8 Z" fill="#C99A62" stroke={outline} strokeWidth="2.2" />
              <circle cx="17" cy="8" r="3" fill="#FFF8EA" stroke={outline} strokeWidth="1.5" />
              <text x="17" y="30" textAnchor="middle" fontFamily="inherit" fontWeight="800" fontSize="10" fill="#0B1026">
                {year}
              </text>
            </g>
          </svg>
        </motion.button>
      </div>

      {plus > 0 && (
        <motion.span
          key={`plus-${plus}`}
          aria-hidden="true"
          className="pointer-events-none absolute top-[30%] right-[6%] grid size-12 place-items-center rounded-full border-4 border-white bg-pop text-[18px] font-black text-white"
          initial={{ scale: 0, opacity: 1 }}
          animate={{ scale: [0, 1.2, 1, 1], opacity: [1, 1, 1, 0] }}
          transition={{
            duration: 1.8,
            times: [0, 0.2, 0.3, 1],
            ease: "easeOut",
          }}
        >
          +1
        </motion.span>
      )}
      {children}
    </div>
  );
}
