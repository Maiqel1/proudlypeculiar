"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useSession } from "@/features/auth/session";

export function SessionRefresh({ expect }: { expect: "in" | "out" }) {
  const session = useSession();
  const router = useRouter();
  const done = useRef(false);
  useEffect(() => {
    if (session.status === "loading" || session.status === expect || done.current) return;
    done.current = true;
    router.refresh();
  }, [session.status, expect, router]);
  return null;
}
