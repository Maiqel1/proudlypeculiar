"use client";

import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Turnstile, turnstileEnabled } from "@/components/Turnstile";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Input, Label, Textarea } from "@/components/ui/Field";
import { useSession } from "@/features/auth/session";
import { browserClient } from "@/lib/supabase/client";

export function HelpForm() {
  const session = useSession();
  const from = useSearchParams().get("from");
  const signedInEmail = session.status === "in" ? (session.user.email ?? "") : "";
  const [typed, setTyped] = useState<string | null>(null);
  const email = typed ?? signedInEmail;
  const [message, setMessage] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { data } = (await browserClient()?.auth.getSession()) ?? { data: { session: null } };
      const auth: Record<string, string> = data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {};
      const res = await fetch("/api/help", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...auth },
        body: JSON.stringify({ email, message, token, page: from && from.startsWith("/") ? from : null }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof body.error === "string" ? body.error : "Couldn't send that. Try again.");
      setSent(email.trim());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-card border border-line bg-card p-6 lg:p-8">
        <h2 className="text-[24px] font-black tracking-[-0.035em]">Got it.</h2>
        <p className="text-[15px] leading-[1.55] font-medium text-muted">
          We&apos;ll reply to <strong className="text-ink">{sent}</strong>. Check your spam folder if you don&apos;t see it.
        </p>
        <ButtonLink href={from && from.startsWith("/") ? from : "/"} variant="ink" size="md" arrow>
          Back to the site
        </ButtonLink>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-card border border-line bg-card p-6 lg:p-8">
      <Label>
        Your email
        <Input
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="you@example.com"
        />
      </Label>
      <Label>
        What&apos;s going on?
        <Textarea
          required
          rows={7}
          maxLength={4000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us what happened, and on which phone or browser if something broke."
        />
      </Label>
      <Turnstile onToken={setToken} />
      {error && (
        <p role="alert" className="text-[14px] font-bold">
          {error}
        </p>
      )}
      <Button type="submit" variant="blue" block disabled={busy || message.trim().length < 3 || (turnstileEnabled && !token)}>
        {busy ? "Sending…" : "Send"}
      </Button>
    </form>
  );
}
