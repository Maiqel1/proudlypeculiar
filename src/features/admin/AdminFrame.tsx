import Link from "next/link";
import type { ReactNode } from "react";
import { JarObj } from "@/components/objects/JarObj";
import { SignedInOnly } from "@/features/auth/Gate";
import { ToolShell } from "@/features/home/ToolShell";
import { cn } from "@/lib/cn";

const TABS = [
  { id: "stats", label: "Stats", href: "/admin" },
  { id: "emails", label: "Emails", href: "/admin/emails" },
  { id: "help", label: "Help", href: "/admin/help" },
  { id: "people", label: "People", href: "/admin/people" },
] as const;

export type AdminTab = (typeof TABS)[number]["id"];

export function AdminFrame({ current, children }: { current: AdminTab; children: ReactNode }) {
  return (
    <ToolShell inAdmin>
      <SignedInOnly title="Admin" reason="Sign in with the admin email to run the site." object={<JarObj className="h-auto w-full" />}>
        <nav aria-label="Admin" className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pt-4 lg:pt-8">
          {TABS.map((t) => (
            <Link
              key={t.id}
              href={t.href}
              aria-current={t.id === current ? "page" : undefined}
              className={cn(
                "flex min-h-11 shrink-0 items-center rounded-full border border-line px-4 text-[14px] font-bold transition-transform duration-200 ease-spring active:scale-95",
                t.id === current ? "bg-ink text-white" : "bg-white text-ink hover:border-ink",
              )}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        {children}
      </SignedInOnly>
    </ToolShell>
  );
}
