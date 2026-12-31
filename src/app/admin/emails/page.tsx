import type { Metadata } from "next";
import { AdminFrame } from "@/features/admin/AdminFrame";
import { EmailsAdmin } from "@/features/admin/EmailsAdmin";

export const metadata: Metadata = { title: "Admin: emails", robots: { index: false, follow: false } };

export default function AdminEmailsPage() {
  return (
    <AdminFrame current="emails">
      <EmailsAdmin />
    </AdminFrame>
  );
}
