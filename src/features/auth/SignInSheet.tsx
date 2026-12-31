"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Turnstile, turnstileEnabled } from "@/components/Turnstile";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Field";
import { Google } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/Sheet";
import { browserClient, supabaseConfigured } from "@/lib/supabase/client";
import { GoogleButton, googlePopupEnabled } from "./GoogleButton";

type SignInSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  reason?: string;
  next?: string;
  onSignedIn?: () => void;
};

export function SignInSheet({ open, onOpenChange, title = "Keep it safe", reason, next: nextPath, onSignedIn }: SignInSheetProps) {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close(next: boolean) {
    onOpenChange(next);
    if (!next) {
      setStep("email");
      setCode("");
      setError(null);
    }
  }

  async function google() {
    const sb = browserClient();
    if (!sb) return;
    setBusy(true);
    setError(null);
    const next = nextPath ?? window.location.pathname + window.location.search;
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) {
      setError("Google sign-in didn't start. Try email instead.");
      setBusy(false);
    }
  }

  async function googleCode(code: string) {
    const sb = browserClient();
    if (!sb) return;
    setError(null);
    const res = await fetch("/api/auth/google", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    }).catch(() => null);
    if (res?.status === 503) {
      await google();
      return;
    }
    const tokens = res?.ok ? ((await res.json()) as { idToken: string; accessToken: string | null }) : null;
    const { error } = tokens
      ? await sb.auth.signInWithIdToken({ provider: "google", token: tokens.idToken, access_token: tokens.accessToken ?? undefined })
      : { error: true };
    setBusy(false);
    if (error) {
      setError("Google sign-in didn't work. Try again, or use your email.");
      return;
    }
    close(false);
    onSignedIn?.();
  }

  async function sendCode(e: FormEvent) {
    e.preventDefault();
    const sb = browserClient();
    if (!sb) return;
    setBusy(true);
    setError(null);
    const { error } = await sb.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: true, captchaToken: token ?? undefined },
    });
    setBusy(false);
    if (error) {
      setError(error.status === 429 ? "Too many tries. Wait a minute and try again." : "Couldn't send the code. Check the email and try again.");
      return;
    }
    setStep("code");
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    const sb = browserClient();
    if (!sb) return;
    setBusy(true);
    setError(null);
    const { error } = await sb.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
    setBusy(false);
    if (error) {
      setError("That code didn't work. Check it, or send a new one.");
      return;
    }
    close(false);
    onSignedIn?.();
  }

  return (
    <Sheet
      open={open}
      onOpenChange={close}
      title={title}
      description={reason ?? "Sign in so your things are saved to your account and follow you to any phone."}
    >
      {!supabaseConfigured ? (
        <p className="rounded-[16px] bg-page p-4 text-[14px] font-semibold text-muted">
          Sign-in isn&apos;t switched on yet. Your work stays saved on this phone for now.
        </p>
      ) : step === "email" ? (
        <div className="flex flex-col gap-4">
          {googlePopupEnabled ? (
            <GoogleButton
              disabled={busy}
              onStart={() => {
                setBusy(true);
                setError(null);
              }}
              onCode={(code) => void googleCode(code)}
              onCancel={() => setBusy(false)}
              onRedirect={() => void google()}
            />
          ) : (
            <Button variant="outline" block onClick={google} disabled={busy}>
              <Google />
              Continue with Google
            </Button>
          )}
          <div className="flex items-center gap-3 text-[12px] font-bold text-faint">
            <span className="h-px flex-1 bg-line" />
            or use your email
            <span className="h-px flex-1 bg-line" />
          </div>
          <form onSubmit={sendCode} className="flex flex-col gap-4">
            <Label>
              Email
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
              <p role="alert" className="text-[13px] font-bold">
                {error}
              </p>
            )}
            <Button type="submit" variant="ink" block disabled={busy || (turnstileEnabled && !token)}>
              {busy ? "Sending…" : "Send me a code"}
            </Button>
          </form>
        </div>
      ) : (
        <form onSubmit={verify} className="flex flex-col gap-4">
          <p className="text-[14px] leading-relaxed text-muted">
            We sent a code to <strong className="text-ink">{email}</strong>. It might take a minute.
          </p>
          <Label>
            Code
            <Input
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={10}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className="text-center text-[24px] font-black tracking-[0.4em]"
              placeholder="••••••"
            />
          </Label>
          {error && (
            <p role="alert" className="text-[13px] font-bold">
              {error}
            </p>
          )}
          <Button type="submit" variant="blue" block disabled={busy || code.length < 6}>
            {busy ? "Checking…" : "Sign in"}
          </Button>
          <Button variant="link" size="md" onClick={() => setStep("email")}>
            Use a different email
          </Button>
        </form>
      )}
      {supabaseConfigured && (
        <Link
          href="/help"
          onClick={(e) => {
            e.preventDefault();
            close(false);
            router.push(`/help?from=${encodeURIComponent(window.location.pathname)}`);
          }}
          className="mt-3 inline-flex min-h-11 items-center justify-center self-center text-[13px] font-bold text-muted underline-offset-4 hover:underline"
        >
          Trouble signing in? Get help
        </Link>
      )}
    </Sheet>
  );
}
