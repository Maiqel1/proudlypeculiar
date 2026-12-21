"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { Turnstile, turnstileEnabled } from "@/components/Turnstile";
import { cn } from "@/lib/cn";
import { Button } from "./Button";
import { Input, Label } from "./Field";
import { Sheet } from "./Sheet";
import { Stamp } from "./Stamp";

type NotifyMeProps = {
  feature: "dates" | "cover-story";
  featureName: string;
  opensPhrase: string;
  onDark?: boolean;
  className?: string;
};

const storageKey = (f: string) => `pp:notify:${f}`;

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}

export function NotifyMe({ feature, featureName, opensPhrase, onDark = false, className }: NotifyMeProps) {
  const stored = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(storageKey(feature)) === "1",
    () => false,
  );
  const [justDone, setJustDone] = useState(false);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/notify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, feature, token }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Try again.");
        return;
      }
      window.localStorage.setItem(storageKey(feature), "1");
      setJustDone(true);
      setOpen(false);
    } catch {
      setError("No connection. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (stored || justDone) {
    return (
      <Stamp onDark={onDark} className={className}>
        We&apos;ll ping you
      </Stamp>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "min-h-11 w-full rounded-full text-[13px] font-extrabold lg:min-h-12 lg:text-[14px]",
          "transition-transform duration-200 ease-spring active:scale-[0.97]",
          onDark ? "bg-white text-ink" : "bg-ink text-white",
          className,
        )}
      >
        Notify me
      </button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title={`${featureName} opens ${opensPhrase}`}
        description="Leave your email and we'll send one message the day it opens. Nothing else."
      >
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Label>
            Your email
            <Input
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </Label>
          <Turnstile onToken={setToken} />
          {error && (
            <p role="alert" className="text-[13px] font-bold text-ink">
              {error}
            </p>
          )}
          <Button type="submit" variant="blue" block disabled={busy || (turnstileEnabled && !token)}>
            {busy ? "Sending…" : "Ping me when it opens"}
          </Button>
        </form>
      </Sheet>
    </>
  );
}
