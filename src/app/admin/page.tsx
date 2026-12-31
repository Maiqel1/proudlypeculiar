import type { Metadata } from "next";
import { AdminFrame } from "@/features/admin/AdminFrame";
import { StatsAdmin } from "@/features/admin/StatsAdmin";

export const metadata: Metadata = { title: "Site stats", robots: { index: false, follow: false } };

export default function AdminPage() {
  return (
    <AdminFrame current="stats">
      <StatsAdmin />
    </AdminFrame>
  );
}
