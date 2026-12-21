"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Stamp } from "@/components/ui/Stamp";
import { COVER_STORY_PRICE, publishLine } from "@/lib/payments";
import { Ticket, useOrigin } from "./InviteTicket";
import { readPath, type Issue } from "./model";
import { updateIssue } from "./store";

type PublishBarProps = {
  issue: Issue;
  onChange: (published: boolean) => void;
  preview: ReactNode;
};

export function PublishBar({ issue, onChange, preview }: PublishBarProps) {
  const origin = useOrigin();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function setPublished(next: boolean) {
    setBusy(true);
    setError(null);
    try {
      await updateIssue(issue.id, { published: next });
      onChange(next);
      setConfirming(false);
    } catch {
      setError(next ? "Couldn't publish it. Try again." : "Couldn't take it down. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (issue.published) {
    return (
      <div className="flex flex-col gap-3 rounded-[28px] bg-white p-5 text-ink">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[15px] font-bold">It&apos;s out. Anyone with the link can read it.</p>
          <Stamp>Published</Stamp>
        </div>
        <Ticket label="READ IT HERE" url={`${origin}${readPath(issue.slug)}`} />
        <div className="flex flex-wrap items-center gap-2">
          {preview}
          <Button variant="link" size="sm" onClick={() => setPublished(false)} disabled={busy}>
            Take it down
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-[13px] font-bold text-pop">
            {error}
          </p>
        )}
      </div>
    );
  }

  const line = issue.unlocked ? "Ready when you are. Publish it and the watermark comes off." : publishLine();

  return (
    <div className="flex flex-col gap-3 rounded-[28px] bg-white p-5 text-ink sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:rounded-full sm:py-3 sm:pr-3 sm:pl-6">
      <p className="text-[15px] font-bold">
        {COVER_STORY_PRICE && !issue.unlocked ? (
          <>
            Free to make. Publish the flipbook + PDF for <span className="text-accent">{COVER_STORY_PRICE}</span>.
          </>
        ) : (
          line
        )}
      </p>
      <div className="flex flex-wrap gap-2">
        {preview}
        <Button
          variant="ink"
          size="md"
          disabled={!issue.unlocked || busy}
          onClick={() => (confirming ? setPublished(true) : setConfirming(true))}
        >
          {confirming ? "Tap again to publish" : "Publish this issue"}
        </Button>
      </div>
      {confirming && <p className="w-full text-[13px] font-semibold text-muted">Once it&apos;s out, new letters stop coming in.</p>}
      {error && (
        <p role="alert" className="w-full text-[13px] font-bold text-pop">
          {error}
        </p>
      )}
    </div>
  );
}
