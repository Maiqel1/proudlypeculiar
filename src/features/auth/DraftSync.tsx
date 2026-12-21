"use client";

import { useEffect } from "react";
import { useSession } from "./session";
import { syncDrafts } from "./sync";

export function DraftSync() {
  const session = useSession();
  const userId = session.status === "in" ? session.user.id : null;
  useEffect(() => {
    if (userId) void syncDrafts(userId);
  }, [userId]);
  return null;
}
