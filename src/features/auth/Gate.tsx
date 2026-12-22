"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { supabaseConfigured } from "@/lib/supabase/client";
import { SignInSheet } from "./SignInSheet";
import { useSession } from "./session";

export type GateAsk = { title: string; reason: string; next?: string; then?: () => void };

export function useGate() {
  const session = useSession();
  const [open, setOpen] = useState(false);
  const [ask, setAsk] = useState<GateAsk | null>(null);
  const signedIn = session.status === "in" || !supabaseConfigured;

  function require(next: GateAsk) {
    if (signedIn) return true;
    setAsk(next);
    setOpen(true);
    return false;
  }

  const sheet = (
    <SignInSheet
      open={open}
      onOpenChange={setOpen}
      title={ask?.title}
      reason={ask?.reason}
      next={ask?.next}
      onSignedIn={() => ask?.then?.()}
    />
  );

  return { session, signedIn, require, sheet };
}

type SignedInOnlyProps = {
  title: string;
  reason: string;
  object?: ReactNode;
  dark?: boolean;
  children: ReactNode;
};

export function SignedInOnly({ title, reason, object, dark = false, children }: SignedInOnlyProps) {
  const session = useSession();
  const [open, setOpen] = useState(false);
  if (!supabaseConfigured || session.status === "in") return children;
  if (session.status === "loading") return <div className="flex-1" />;
  return (
    <section className="grid flex-1 content-center items-center gap-10 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] lg:gap-16 lg:py-20">
      <div className="flex flex-col items-start gap-5">
        <h1 className="display text-[44px] sm:text-[60px] lg:text-[clamp(64px,6vw,96px)]">{title}</h1>
        <p className={cn("max-w-[480px] text-[16px] leading-[1.55] font-medium lg:text-[19px]", dark ? "text-white/75" : "text-muted")}>{reason}</p>
        <Button variant={dark ? "white" : "ink"} size="lg" onClick={() => setOpen(true)} className="mt-2">
          Sign in
        </Button>
      </div>
      {object && <div className="mx-auto w-[min(260px,60vw)] lg:w-[min(380px,100%)]">{object}</div>}
      <SignInSheet open={open} onOpenChange={setOpen} title="Sign in" reason={reason} />
    </section>
  );
}

export function SendHomeIfSignedOut({ to }: { to: string }) {
  const session = useSession();
  const router = useRouter();
  useEffect(() => {
    if (supabaseConfigured && session.status === "out") router.replace(to);
  }, [session.status, router, to]);
  return null;
}
