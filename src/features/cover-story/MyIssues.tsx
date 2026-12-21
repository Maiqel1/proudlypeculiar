"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "@/components/ui/icons";
import { Eyebrow } from "@/components/ui/Surfaces";
import { useSession } from "@/features/auth/session";
import { issueTitle, issueYear, occasionLabel, organiserPath, type Issue } from "./model";
import { listMyIssues } from "./store";

export function MyIssues() {
  const session = useSession();
  const userId = session.status === "in" ? session.user.id : null;
  const [issues, setIssues] = useState<{ owner: string; list: Issue[] } | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    listMyIssues()
      .then((list) => !cancelled && setIssues({ owner: userId, list }))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const list = issues && issues.owner === userId ? issues.list : [];
  if (list.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <Eyebrow tone="dark">YOUR ISSUES</Eyebrow>
      <ul className="grid gap-3 sm:grid-cols-2">
        {list.map((issue) => (
          <li key={issue.id}>
            <Link
              href={organiserPath(issue.slug)}
              className="flex min-h-[76px] items-center justify-between gap-3 rounded-[22px] border border-white/15 bg-ink-2 px-5 py-4 transition-transform duration-200 ease-spring hover:-translate-y-0.5 active:scale-[0.98]"
            >
              <span className="min-w-0">
                <span className="block truncate text-[18px] font-extrabold tracking-[-0.02em]">{issueTitle(issue)}</span>
                <span className="text-[13px] font-semibold text-white/60">
                  {occasionLabel(issue.occasion)} {issueYear(issue)}, {issue.published ? "published" : "draft"}
                </span>
              </span>
              <ArrowRight size={20} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
