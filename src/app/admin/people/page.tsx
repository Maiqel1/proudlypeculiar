import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminFrame } from "@/features/admin/AdminFrame";
import { PeopleAdmin } from "@/features/admin/PeopleAdmin";

export const metadata: Metadata = { title: "Admin: people", robots: { index: false, follow: false } };

export default function AdminPeoplePage() {
  return (
    <AdminFrame current="people">
      <Suspense>
        <PeopleAdmin />
      </Suspense>
    </AdminFrame>
  );
}
