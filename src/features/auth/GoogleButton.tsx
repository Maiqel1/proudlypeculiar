"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { Google } from "@/components/ui/icons";

type CodeClient = { requestCode: () => void };
type CodeResponse = { code?: string; error?: string };

declare global {
  interface Window {
    google?: { accounts: { oauth2: { initCodeClient: (opts: Record<string, unknown>) => CodeClient } } };
  }
}

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

export const googlePopupEnabled = Boolean(CLIENT_ID);

let loader: Promise<void> | null = null;

function loadGoogle() {
  if (loader) return loader;
  loader = new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loader = null;
      reject(new Error("google failed to load"));
    };
    document.head.appendChild(s);
  });
  return loader;
}

type GoogleButtonProps = {
  disabled?: boolean;
  onStart: () => void;
  onCode: (code: string) => void;
  onCancel: () => void;
  onRedirect: () => void;
};

export function GoogleButton({ disabled, onStart, onCode, onCancel, onRedirect }: GoogleButtonProps) {
  const client = useRef<CodeClient | null>(null);
  const handlers = useRef({ onCode, onCancel, onRedirect });

  useEffect(() => {
    handlers.current = { onCode, onCancel, onRedirect };
  }, [onCode, onCancel, onRedirect]);

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;
    loadGoogle()
      .then(() => {
        const oauth = window.google?.accounts.oauth2;
        if (cancelled || !oauth) return;
        client.current = oauth.initCodeClient({
          client_id: CLIENT_ID,
          scope: "openid email profile",
          ux_mode: "popup",
          select_account: true,
          callback: (r: CodeResponse) => (r.code ? handlers.current.onCode(r.code) : handlers.current.onCancel()),
          error_callback: (e: { type?: string }) =>
            e.type === "popup_failed_to_open" ? handlers.current.onRedirect() : handlers.current.onCancel(),
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  function start() {
    if (!client.current) {
      onRedirect();
      return;
    }
    onStart();
    client.current.requestCode();
  }

  return (
    <Button variant="outline" block onClick={start} disabled={disabled}>
      <Google />
      Continue with Google
    </Button>
  );
}
