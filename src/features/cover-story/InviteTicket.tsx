"use client";

import { motion } from "motion/react";
import { useState, useSyncExternalStore } from "react";
import { buttonClass } from "@/components/ui/Button";
import { Check, Copy } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { SITE } from "@/lib/site";
import { firstName, invitePath, occasionLabel, possessive, type Issue } from "./model";

const noop = () => () => {};

export function useOrigin() {
  return useSyncExternalStore(
    noop,
    () => window.location.origin,
    () => `https://${SITE.domain}`,
  );
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function inviteMessage(issue: Pick<Issue, "honoree" | "occasion">, url: string) {
  const who = firstName(issue.honoree);
  const what = issue.occasion === "other" ? who : `${possessive(who)} ${occasionLabel(issue.occasion).toLowerCase()}`;
  return `We're making a magazine for ${what}. Write a letter for it, no account needed: ${url}`;
}

export function CopyButton({ text, label = "Copy", onDark = false }: { text: string; label?: string; onDark?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        if (await copyText(text)) {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        }
      }}
      className={buttonClass({ variant: onDark ? "white" : "ink", size: "sm" })}
    >
      {copied ? <Check size={16} /> : <Copy size={16} />}
      {copied ? "Copied" : label}
    </button>
  );
}

export function Ticket({ label, url, className }: { label: string; url: string; className?: string }) {
  const display = url.replace(/^https?:\/\//, "");
  return (
    <div
      className={cn(
        "relative flex items-center justify-between gap-2.5 rounded-[16px] border border-dashed border-line-strong bg-page py-3.5 pr-3.5 pl-[18px]",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="absolute top-1/2 -left-2 size-4 -translate-y-1/2 rounded-full border border-dashed border-line-strong bg-card [clip-path:inset(0_0_0_50%)]"
      />
      <span
        aria-hidden="true"
        className="absolute top-1/2 -right-2 size-4 -translate-y-1/2 rounded-full border border-dashed border-line-strong bg-card [clip-path:inset(0_50%_0_0)]"
      />
      <span className="min-w-0">
        <span className="block text-[10px] font-extrabold tracking-[0.18em] text-muted">{label}</span>
        <span className="block truncate text-[13px] font-bold">{display}</span>
      </span>
      <CopyButton text={url} />
    </div>
  );
}

export function InviteTicket({
  issue,
  printing = false,
}: {
  issue: Pick<Issue, "inviteToken" | "honoree" | "occasion">;
  printing?: boolean;
}) {
  const origin = useOrigin();
  const url = `${origin}${invitePath(issue.inviteToken)}`;
  const wa = `https://wa.me/?text=${encodeURIComponent(inviteMessage(issue, `${url}?src=wa`))}`;
  return (
    <div>
      <div aria-hidden="true" className="relative z-10 mx-1 h-3 rounded-full bg-ink shadow-[0_3px_0_rgba(11,16,38,.15)]" />
      <div className="-mt-1.5 overflow-hidden px-3 pt-1.5 pb-2">
        <motion.div
          initial={printing ? { y: "-104%" } : false}
          animate={{ y: 0 }}
          transition={{ type: "spring", stiffness: 60, damping: 14, delay: 0.35 }}
        >
          <Ticket label="INVITE LINK" url={url} />
        </motion.div>
      </div>
      <a
        href={wa}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClass({ variant: "blue", size: "lg", block: true, className: "mt-2" })}
      >
        Share on WhatsApp
      </a>
    </div>
  );
}
