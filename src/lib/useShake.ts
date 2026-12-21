"use client";

import { useEffect, useRef, useState } from "react";

type MotionPermission = { requestPermission?: () => Promise<"granted" | "denied"> };

function motionApi(): MotionPermission | null {
  if (typeof window === "undefined" || !("DeviceMotionEvent" in window)) return null;
  return window.DeviceMotionEvent as unknown as MotionPermission;
}

export function useShake(onShake: () => void) {
  const handler = useRef(onShake);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    handler.current = onShake;
  });

  useEffect(() => {
    const api = motionApi();
    if (!api || (api.requestPermission && !allowed)) return;
    let last = 0;
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.acceleration;
      const g = e.accelerationIncludingGravity;
      const mag = a?.x != null ? Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0) : Math.hypot(g?.x ?? 0, g?.y ?? 0, g?.z ?? 0) - 9.8;
      const now = Date.now();
      if (mag > 15 && now - last > 1600) {
        last = now;
        handler.current();
      }
    };
    window.addEventListener("devicemotion", onMotion);
    return () => window.removeEventListener("devicemotion", onMotion);
  }, [allowed]);

  return async function askForMotion() {
    const api = motionApi();
    if (!api?.requestPermission || allowed) return;
    const res = await api.requestPermission().catch(() => "denied" as const);
    if (res === "granted") setAllowed(true);
  };
}
