"use client";

import { del, get, set } from "idb-keyval";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Label, Textarea } from "@/components/ui/Field";
import { Plus } from "@/components/ui/icons";
import { SignInSheet } from "@/features/auth/SignInSheet";
import { useSession } from "@/features/auth/session";
import { cn } from "@/lib/cn";
import { publishLine } from "@/lib/payments";
import { supabaseConfigured } from "@/lib/supabase/client";
import { COVER_LINES_MAX, HONOREE_MAX, OCCASIONS, organiserPath, type Occasion } from "./model";
import { buildPages, issueMeta } from "./pages";
import { PageView } from "./PageView";
import { createIssue, setCoverPhoto } from "./store";

const DRAFT = "pp:cs:new";

type Draft = { honoree: string; occasion: Occasion; coverLines: string; cover: Blob | null };

export function OccasionChips({ value, onChange }: { value: Occasion; onChange: (o: Occasion) => void }) {
  return (
    <div role="group" aria-label="The occasion" className="flex flex-wrap gap-1.5">
      {OCCASIONS.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.id)}
            className={cn(
              "min-h-11 rounded-full px-3.5 text-[13px] transition-transform duration-200 ease-spring active:scale-95",
              on ? "bg-ink font-bold text-white" : "bg-page font-semibold text-ink",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function CoverPicker({ url, onPick, className }: { url: string | null; onPick: (file: File) => void; className?: string }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => input.current?.click()}
        aria-label={url ? "Change the cover photo" : "Add a cover photo"}
        className={cn(
          "relative grid aspect-[3/4] w-[108px] shrink-0 place-items-center overflow-hidden rounded-[12px] bg-haze/60 text-center text-[11px] font-bold text-muted",
          "transition-transform duration-200 ease-spring active:scale-95",
          className,
        )}
      >
        {url ? (
          <img src={url} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-1.5">
            <Plus size={18} />
            Cover photo
          </span>
        )}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPick(f);
          e.target.value = "";
        }}
      />
    </>
  );
}

const PREVIEW_PHOTO = "preview:cover";
const noop = () => () => {};
const yearStamp = () => `${new Date().getFullYear()}-06-01T00:00:00.000Z`;

export function NewIssue() {
  const router = useRouter();
  const session = useSession();
  const [honoree, setHonoree] = useState("");
  const [occasion, setOccasion] = useState<Occasion>("farewell");
  const [coverLines, setCoverLines] = useState("");
  const [cover, setCover] = useState<{ blob: Blob; url: string } | null>(null);
  const coverRef = useRef(cover);
  const [restored, setRestored] = useState(false);
  const [signIn, setSignIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const thisYear = useSyncExternalStore(noop, yearStamp, () => "");

  useEffect(() => {
    get<Draft>(DRAFT)
      .then((d) => {
        if (d) {
          setHonoree(d.honoree ?? "");
          setOccasion(d.occasion ?? "farewell");
          setCoverLines(d.coverLines ?? "");
          if (d.cover instanceof Blob) setCover({ blob: d.cover, url: URL.createObjectURL(d.cover) });
        }
      })
      .catch(() => {})
      .finally(() => setRestored(true));
  }, []);

  useEffect(() => {
    coverRef.current = cover;
  });

  useEffect(
    () => () => {
      if (coverRef.current) URL.revokeObjectURL(coverRef.current.url);
    },
    [],
  );

  function pickCover(file: File) {
    if (cover) URL.revokeObjectURL(cover.url);
    setCover({ blob: file, url: URL.createObjectURL(file) });
  }

  useEffect(() => {
    if (!restored) return;
    const t = window.setTimeout(() => {
      set(DRAFT, { honoree, occasion, coverLines, cover: cover?.blob ?? null } satisfies Draft).catch(() => {});
    }, 400);
    return () => window.clearTimeout(t);
  }, [restored, honoree, occasion, coverLines, cover]);

  const preview = useMemo(() => {
    if (!thisYear) return null;
    const issue = {
      honoree: honoree.trim() || "Ada Okafor",
      occasion,
      createdAt: thisYear,
      coverLines: coverLines.trim() || null,
      coverPhotoPath: cover ? PREVIEW_PHOTO : null,
      introLetter: null,
    };
    return { page: buildPages({ issue, sections: [], submissions: [] })[0], meta: issueMeta(issue) };
  }, [thisYear, honoree, occasion, coverLines, cover]);

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const issue = await createIssue({ honoree, occasion, coverLines });
      if (cover) await setCoverPhoto(issue, cover.blob).catch(() => {});
      await del(DRAFT).catch(() => {});
      router.push(`${organiserPath(issue.slug)}?new=1`);
    } catch {
      setError("Couldn't start the issue. Try again.");
      setBusy(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!honoree.trim()) {
      setError("Who's it for? Add a name first.");
      return;
    }
    if (!supabaseConfigured) {
      setError("Cover Story isn't switched on yet.");
      return;
    }
    if (session.status !== "in") {
      await set(DRAFT, { honoree, occasion, coverLines, cover: cover?.blob ?? null } satisfies Draft).catch(() => {});
      setSignIn(true);
      return;
    }
    await create();
  }

  return (
    <form
      onSubmit={submit}
      className="flex flex-1 flex-col pt-2 pb-[max(24px,env(safe-area-inset-bottom))] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] lg:items-center lg:gap-x-20 lg:pb-12"
    >
      <div className="flex flex-1 flex-col gap-4 lg:max-w-[560px]">
        <h1 className="display text-[40px] sm:text-[52px] lg:text-[72px]">New issue</h1>
        <Label>
          WHO&apos;S IT FOR?
          <Input
            value={honoree}
            onChange={(e) => setHonoree(e.target.value)}
            maxLength={HONOREE_MAX}
            placeholder="Ada Okafor"
            autoComplete="off"
            required
          />
        </Label>
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-bold tracking-[0.14em] text-muted">THE OCCASION</span>
          <OccasionChips value={occasion} onChange={setOccasion} />
        </div>
        <div className="flex items-stretch gap-3">
          <CoverPicker url={cover?.url ?? null} onPick={pickCover} />
          <Label className="flex-1">
            <span className="flex justify-between">
              COVER LINES
              <span className="tracking-normal tabular-nums">
                {coverLines.length}/{COVER_LINES_MAX}
              </span>
            </span>
            <Textarea
              value={coverLines}
              onChange={(e) => setCoverLines(e.target.value)}
              maxLength={COVER_LINES_MAX}
              placeholder="The girl who made Lagos feel like home."
              className="flex-1 px-3 py-2.5 text-[13px] leading-[1.45]"
            />
          </Label>
        </div>

        <div className="mt-auto flex flex-col gap-3 pt-2">
          <div className="relative flex items-center gap-2.5 rounded-[16px] border border-dashed border-line-strong px-[18px] py-3.5 text-muted">
            <span className="min-w-0">
              <span className="block text-[10px] font-extrabold tracking-[0.18em]">INVITE LINK</span>
              <span className="block text-[13px] font-semibold">Prints here once you start.</span>
            </span>
          </div>
          {error && (
            <p role="alert" className="text-[13px] font-bold text-pop">
              {error}
            </p>
          )}
          <Button type="submit" variant="blue" size="lg" block disabled={busy}>
            {busy ? "Printing…" : "Print the invite link"}
          </Button>
          <p className="text-center text-[12px] font-medium text-muted">{publishLine()}</p>
        </div>
      </div>

      {preview && (
        <div aria-hidden="true" className="hidden lg:block">
          <div className="w-full max-w-[440px] -rotate-2 shadow-deep transition-transform duration-300 ease-spring hover:rotate-0">
            <PageView page={preview.page} meta={preview.meta} urls={cover ? { [PREVIEW_PHOTO]: cover.url } : {}} />
          </div>
        </div>
      )}

      <SignInSheet
        open={signIn}
        onOpenChange={setSignIn}
        title="Make it yours"
        reason="Sign in so this issue stays yours. Your friends won't need an account to write."
        onSignedIn={create}
      />
    </form>
  );
}
