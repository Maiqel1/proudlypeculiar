"use client";

import { useEffect, useMemo, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { StepBar } from "@/components/ui/StepBar";
import { useSession } from "@/features/auth/session";
import { Flipbook } from "./Flipbook";
import {
  organiserPath,
  toIssue,
  toSection,
  toSubmission,
  type Issue,
  type IssueRow,
  type Section,
  type SectionRow,
  type Submission,
  type SubmissionRow,
} from "./model";
import { buildPages, issueMeta, photoPaths } from "./pages";
import { PdfButton } from "./PdfButton";
import { PublishBar } from "./PublishBar";
import { issueUrls, loadOwnIssue } from "./store";

type Book = { issue: Issue; sections: Section[]; submissions: Submission[]; urls: Record<string, string>; owner: boolean };
type State = { status: "loading" } | { status: "missing" } | ({ status: "ready" } & Book);

type ReadResponse = { issue: IssueRow; sections: SectionRow[]; submissions: SubmissionRow[]; urls: Record<string, string> };

export function Reader({ slug }: { slug: string }) {
  const session = useSession();
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    if (session.status === "loading") return;
    let cancelled = false;
    (async () => {
      if (session.status === "in") {
        const own = await loadOwnIssue(slug).catch(() => null);
        if (own) {
          const urls = await issueUrls(photoPaths(buildPages(own))).catch(() => ({}));
          if (!cancelled) setState({ status: "ready", ...own, urls, owner: true });
          return;
        }
      }
      const res = await fetch(`/api/cover-story/read?slug=${encodeURIComponent(slug)}`).catch(() => null);
      if (cancelled) return;
      if (!res?.ok) {
        setState({ status: "missing" });
        return;
      }
      const body = (await res.json()) as ReadResponse;
      if (cancelled) return;
      setState({
        status: "ready",
        issue: toIssue(body.issue),
        sections: body.sections.map(toSection),
        submissions: body.submissions.map(toSubmission),
        urls: body.urls,
        owner: false,
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [slug, session.status]);

  const book = state.status === "ready" ? state : null;
  const pages = useMemo(() => (book ? buildPages(book) : []), [book]);

  if (state.status === "loading") {
    return (
      <>
        <StepBar backHref="/cover-story" label="COVER STORY" onDark inset={false} />
        <div className="mx-auto mt-8 aspect-[148/210] w-[min(78vw,340px)] animate-pulse rounded-[4px] bg-ink-2" aria-busy="true" />
      </>
    );
  }

  if (state.status === "missing") {
    return (
      <>
        <StepBar backHref="/cover-story" label="COVER STORY" onDark inset={false} />
        <div className="flex flex-col items-start gap-3 pt-8">
          <h1 className="display text-[34px]">This issue isn&apos;t out yet.</h1>
          <p className="text-[15px] font-medium text-white/70">Check the link, or ask the person who sent it.</p>
          <ButtonLink href="/cover-story" variant="white" size="lg" className="mt-2">
            What&apos;s Cover Story?
          </ButtonLink>
        </div>
      </>
    );
  }

  const meta = issueMeta(state.issue);
  const watermark = !state.issue.published;

  return (
    <>
      <StepBar
        backHref={state.owner ? organiserPath(slug) : "/cover-story"}
        label={watermark ? "PREVIEW" : "COVER STORY"}
        onDark
        inset={false}
      />
      <div className="flex flex-col gap-5 pt-2 pb-[max(28px,env(safe-area-inset-bottom))]">
        <Flipbook pages={pages} meta={meta} urls={state.urls} watermark={watermark} />
        <div className="mx-auto w-full max-w-[720px]">
          {state.owner ? (
            <PublishBar
              issue={state.issue}
              onChange={(published) => setState((s) => (s.status === "ready" ? { ...s, issue: { ...s.issue, published } } : s))}
              preview={
                <PdfButton
                  pages={pages}
                  meta={meta}
                  urls={state.urls}
                  watermark={watermark}
                  label={watermark ? "Preview PDF" : "Download PDF"}
                />
              }
            />
          ) : (
            <div className="flex flex-col items-center gap-3">
              <PdfButton pages={pages} meta={meta} urls={state.urls} watermark={false} label="Download the PDF" variant="white" />
              <ButtonLink href="/cover-story" variant="link-dark" size="sm">
                Make one for someone you love
              </ButtonLink>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
