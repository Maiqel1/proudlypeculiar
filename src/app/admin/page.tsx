import type { Metadata } from "next";
import { JarObj } from "@/components/objects/JarObj";
import { StatsAdmin } from "@/features/admin/StatsAdmin";
import { SignedInOnly } from "@/features/auth/Gate";
import { ToolShell } from "@/features/home/ToolShell";

export const metadata: Metadata = { title: "Site stats", robots: { index: false, follow: false } };

export default function AdminPage() {
  return (
    <ToolShell>
      <SignedInOnly title="Site stats" reason="Sign in with the admin email to see how the site is doing." object={<JarObj className="h-auto w-full" />}>
        <StatsAdmin />
      </SignedInOnly>
    </ToolShell>
  );
}
