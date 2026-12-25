"use client";

import { useEffect, useRef } from "react";

type GoogleId = {
  initialize: (opts: Record<string, unknown>) => void;
  renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
};

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

export const googleButtonEnabled = Boolean(CLIENT_ID);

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

async function makeNonce() {
  const raw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24))));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  const hashed = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  return { raw, hashed };
}

type GoogleButtonProps = {
  onCredential: (token: string, nonce: string) => void;
  onUnavailable: () => void;
};

export function GoogleButton({ onCredential, onUnavailable }: GoogleButtonProps) {
  const el = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onCredential, onUnavailable });

  useEffect(() => {
    handlers.current = { onCredential, onUnavailable };
  }, [onCredential, onUnavailable]);

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;
    (async () => {
      try {
        const [nonce] = await Promise.all([makeNonce(), loadGoogle()]);
        const id = window.google?.accounts.id;
        const box = el.current;
        if (cancelled || !box) return;
        if (!id) throw new Error("google missing");
        id.initialize({
          client_id: CLIENT_ID,
          nonce: nonce.hashed,
          ux_mode: "popup",
          itp_support: true,
          callback: (r: { credential?: string }) => {
            if (r.credential) handlers.current.onCredential(r.credential, nonce.raw);
          },
        });
        id.renderButton(box, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "pill",
          text: "continue_with",
          logo_alignment: "center",
          width: Math.min(400, Math.round(box.clientWidth)),
        });
      } catch {
        if (!cancelled) handlers.current.onUnavailable();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return <div ref={el} className="flex min-h-11 w-full justify-center" />;
}
