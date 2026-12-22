import type { Metadata } from "next";
import { MagazineObj } from "@/components/objects/MagazineObj";
import { IssueAdmin } from "@/features/admin/IssueAdmin";
import { SignedInOnly } from "@/features/auth/Gate";
import { ToolShell } from "@/features/home/ToolShell";

export const metadata: Metadata = { title: "Unlock an issue", robots: { index: false, follow: false } };

export default function AdminCoverStoryPage() {
  return (
    <ToolShell>
      <SignedInOnly title="Unlock an issue" reason="Sign in with the admin email to unlock Cover Story issues." object={<MagazineObj className="h-auto w-full" />}>
        <IssueAdmin />
      </SignedInOnly>
    </ToolShell>
  );
}
