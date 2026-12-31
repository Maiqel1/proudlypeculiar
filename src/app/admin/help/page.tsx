import type { Metadata } from "next";
import { AdminFrame } from "@/features/admin/AdminFrame";
import { HelpAdmin } from "@/features/admin/HelpAdmin";

export const metadata: Metadata = { title: "Admin: help", robots: { index: false, follow: false } };

export default function AdminHelpPage() {
  return (
    <AdminFrame current="help">
      <HelpAdmin />
    </AdminFrame>
  );
}
