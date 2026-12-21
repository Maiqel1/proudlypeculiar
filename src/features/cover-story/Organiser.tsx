"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { FilterTabs } from "@/components/ui/Chips";
import { Input, Label, Select, Textarea } from "@/components/ui/Field";
import { ArrowLeft } from "@/components/ui/icons";
import { Stamp } from "@/components/ui/Stamp";
import { SignInSheet } from "@/features/auth/SignInSheet";
import { useSession } from "@/features/auth/session";
import { cn } from "@/lib/cn";
import { settle } from "@/lib/motion";
import { InviteTicket } from "./InviteTicket";
import {
  COVER_LINES_MAX,
  HONOREE_MAX,
  INTRO_MAX,
  SECTION_MAX,
  SECTIONS_CAP,
  issueTitle,
  organiserPath,
  readPath,
  type Issue,
  type Section,
  type Submission,
} from "./model";
import { CoverPicker, OccasionChips } from "./NewIssue";
import { buildPages, inBook, issueMeta } from "./pages";
import { PdfButton } from "./PdfButton";
import { PublishBar } from "./PublishBar";
import {
  addSection,
  deleteIssue,
  deleteSubmission,
  issueUrls,
  loadOwnIssue,
  removeSection,
  renameSection,
  saveSectionOrder,
  saveSubmissionOrder,
  setCoverPhoto,
  updateIssue,
  updateSubmission,
  type OwnIssue,
} from "./store";

type Tab = "letters" | "sections" | "cover";
type Load = "loading" | "missing" | "error" | "ready";

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

function allPaths(d: OwnIssue) {
  return [d.issue.coverPhotoPath, ...d.submissions.flatMap((s) => s.photoPaths)].filter((p): p is string => Boolean(p));
}

function Arrow({ up }: { up: boolean }) {
  return <ArrowLeft size={18} className={up ? "rotate-90" : "-rotate-90"} />;
}

function MoveButtons({ index, count, onMove, name }: { index: number; count: number; onMove: (dir: -1 | 1) => void; name: string }) {
  return (
    <span className="flex shrink-0">
      <button
        type="button"
        onClick={() => onMove(-1)}
        disabled={index === 0}
        aria-label={`Move ${name} up`}
        className="grid size-11 place-items-center rounded-full text-ink transition-transform active:scale-90 disabled:opacity-30"
      >
        <Arrow up />
      </button>
      <button
        type="button"
        onClick={() => onMove(1)}
        disabled={index === count - 1}
        aria-label={`Move ${name} down`}
        className="grid size-11 place-items-center rounded-full text-ink transition-transform active:scale-90 disabled:opacity-30"
      >
        <Arrow up={false} />
      </button>
    </span>
  );
}

function TwoTap({ label, confirm, onConfirm, className }: { label: string; confirm: string; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = window.setTimeout(() => setArmed(false), 3500);
    return () => window.clearTimeout(t);
  }, [armed]);
  return (
    <Button
      variant={armed ? "ink" : "soft"}
      size="sm"
      className={className}
      onClick={() => {
        if (armed) onConfirm();
        else setArmed(true);
      }}
    >
      {armed ? confirm : label}
    </Button>
  );
}

type LetterCardProps = {
  s: Submission;
  urls: Record<string, string>;
  sections: Section[];
  order?: { index: number; count: number; onMove: (dir: -1 | 1) => void };
  onStatus: (status: Submission["status"]) => void;
  onSection: (id: string | null) => void;
  onDelete: () => void;
};

function LetterCard({ s, urls, sections, order, onStatus, onSection, onDelete }: LetterCardProps) {
  const [open, setOpen] = useState(false);
  const long = s.letter.length > 220 || s.letter.split("\n").length > 4;
  return (
    <motion.article layoutId={s.id} layout="position" transition={settle} className="rounded-[22px] border border-line bg-white p-4">
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0 pt-1">
          <h3 className="truncate text-[17px] font-extrabold tracking-[-0.02em]">{s.name}</h3>
          <p className="text-[12px] font-semibold text-muted">{dateFmt.format(new Date(s.createdAt))}</p>
        </div>
        {order && <MoveButtons index={order.index} count={order.count} onMove={order.onMove} name={s.name} />}
      </header>
      <p className={cn("mt-2 text-[14px] leading-relaxed font-medium break-words whitespace-pre-line text-muted", !open && "line-clamp-4")}>
        {s.letter}
      </p>
      {long && (
        <button type="button" onClick={() => setOpen((o) => !o)} className="min-h-11 text-[13px] font-bold underline underline-offset-4">
          {open ? "Show less" : "Read all"}
        </button>
      )}
      {s.photoPaths.length > 0 && (
        <div className="mt-3 flex gap-2">
          {s.photoPaths.map((p, i) => (
            <span
              key={p}
              className="relative block size-16 overflow-hidden rounded-[10px] bg-haze/60"
              style={{ rotate: `${i % 2 ? 2 : -2}deg` }}
            >
              {urls[p] && <img src={urls[p]} alt={`Photo ${i + 1} from ${s.name}`} className="size-full object-cover" />}
            </span>
          ))}
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {sections.length > 0 && s.status !== "hidden" && (
          <Select
            aria-label={`Section for ${s.name}`}
            value={s.sectionId && sections.some((x) => x.id === s.sectionId) ? s.sectionId : ""}
            onChange={(e) => onSection(e.target.value || null)}
            className="min-h-10 w-auto max-w-[200px] text-[13px]"
          >
            <option value="">No section</option>
            {sections.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </Select>
        )}
        <span className="ml-auto flex gap-2">
          {s.status !== "approved" && (
            <Button variant="ink" size="sm" onClick={() => onStatus("approved")}>
              Put it in
            </Button>
          )}
          {s.status === "approved" && (
            <Button variant="soft" size="sm" onClick={() => onStatus("pending")}>
              Take it out
            </Button>
          )}
          {s.status === "pending" && (
            <Button variant="soft" size="sm" onClick={() => onStatus("hidden")}>
              Hide
            </Button>
          )}
          {s.status === "hidden" && <TwoTap label="Delete" confirm="Tap again" onConfirm={onDelete} />}
        </span>
      </div>
    </motion.article>
  );
}

function Group({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  if (count === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[17px] font-extrabold tracking-[-0.02em]">
        {title} <span className="text-muted">{count}</span>
      </h2>
      {children}
    </section>
  );
}

export function Organiser({ slug }: { slug: string }) {
  const session = useSession();
  const router = useRouter();
  const search = useSearchParams();
  const [printing] = useState(() => search.get("new") === "1");
  const [load, setLoad] = useState<Load>("loading");
  const [data, setData] = useState<OwnIssue | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<Tab>("letters");
  const [signIn, setSignIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const userId = session.status === "in" ? session.user.id : null;

  useEffect(() => {
    if (printing) router.replace(organiserPath(slug), { scroll: false });
  }, [printing, router, slug]);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    loadOwnIssue(slug)
      .then(async (d) => {
        if (cancelled) return;
        if (!d) {
          setLoad("missing");
          return;
        }
        setData(d);
        setLoad("ready");
        const u = await issueUrls(allPaths(d)).catch(() => ({}));
        if (!cancelled) setUrls(u);
      })
      .catch(() => !cancelled && setLoad("error"));
    return () => {
      cancelled = true;
    };
  }, [slug, userId]);

  const pages = useMemo(() => (data ? buildPages(data) : []), [data]);

  function patch(fn: (d: OwnIssue) => OwnIssue) {
    setData((d) => (d ? fn(d) : d));
  }

  async function attempt(work: () => Promise<unknown>, message: string) {
    setError(null);
    try {
      await work();
    } catch {
      setError(message);
      const fresh = await loadOwnIssue(slug).catch(() => null);
      if (fresh) setData(fresh);
    }
  }

  if (session.status === "loading" || (userId && load === "loading")) {
    return (
      <div className="flex flex-col gap-4 pt-4" aria-busy="true">
        <div className="h-10 w-1/2 animate-pulse rounded-[14px] bg-card" />
        <div className="h-16 animate-pulse rounded-[16px] bg-card" />
        <div className="h-40 animate-pulse rounded-[22px] bg-card" />
      </div>
    );
  }

  if (!userId) {
    return (
      <div className="flex flex-col items-start gap-3 pt-8">
        <h1 className="display text-[34px]">Sign in to open your issue.</h1>
        <p className="text-[15px] font-medium text-muted">Use the same email or Google account you started it with.</p>
        <Button variant="ink" size="lg" onClick={() => setSignIn(true)} className="mt-2">
          Sign in
        </Button>
        <SignInSheet open={signIn} onOpenChange={setSignIn} title="Welcome back" reason="Your issue lives in your account." />
      </div>
    );
  }

  if (load !== "ready" || !data) {
    return (
      <div className="flex flex-col items-start gap-3 pt-8">
        <h1 className="display text-[34px]">{load === "missing" ? "We couldn't find that issue." : "That didn't load."}</h1>
        <p className="text-[15px] font-medium text-muted">
          {load === "missing" ? "It may belong to a different account." : "Check your connection and try again."}
        </p>
        <ButtonLink href="/cover-story" variant="ink" size="lg" className="mt-2">
          Your issues
        </ButtonLink>
      </div>
    );
  }

  const { issue, sections, submissions } = data;
  const known = new Set(sections.map((s) => s.id));
  const pending = submissions.filter((s) => s.status === "pending").sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const approved = inBook(submissions);
  const hidden = submissions.filter((s) => s.status === "hidden");
  const groups = [{ id: null as string | null, name: "No section" }, ...sections].map((g) => ({
    ...g,
    items: approved.filter((s) => (s.sectionId && known.has(s.sectionId) ? s.sectionId : null) === g.id),
  }));

  function setStatus(s: Submission, status: Submission["status"]) {
    const sort = status === "approved" ? Math.max(-1, ...approved.map((x) => x.sort)) + 1 : s.sort;
    patch((d) => ({ ...d, submissions: d.submissions.map((x) => (x.id === s.id ? { ...x, status, sort } : x)) }));
    attempt(() => updateSubmission(s.id, { status, sort }), "Couldn't move that letter. Try again.");
  }

  function setSection(s: Submission, sectionId: string | null) {
    patch((d) => ({ ...d, submissions: d.submissions.map((x) => (x.id === s.id ? { ...x, sectionId } : x)) }));
    attempt(() => updateSubmission(s.id, { sectionId }), "Couldn't change the section. Try again.");
  }

  function move(groupIndex: number, index: number, dir: -1 | 1) {
    const next = groups.map((g) => [...g.items]);
    const list = next[groupIndex];
    const j = index + dir;
    if (j < 0 || j >= list.length) return;
    [list[index], list[j]] = [list[j], list[index]];
    const ids = next.flat().map((s) => s.id);
    patch((d) => ({ ...d, submissions: d.submissions.map((x) => (ids.includes(x.id) ? { ...x, sort: ids.indexOf(x.id) } : x)) }));
    attempt(() => saveSubmissionOrder(ids), "Couldn't save the order. Try again.");
  }

  function remove(s: Submission) {
    patch((d) => ({ ...d, submissions: d.submissions.filter((x) => x.id !== s.id) }));
    attempt(() => deleteSubmission(s), "Couldn't delete that letter. Try again.");
  }

  const card = (s: Submission, order?: LetterCardProps["order"]) => (
    <LetterCard
      key={s.id}
      s={s}
      urls={urls}
      sections={sections}
      order={order}
      onStatus={(st) => setStatus(s, st)}
      onSection={(id) => setSection(s, id)}
      onDelete={() => remove(s)}
    />
  );

  return (
    <div className="flex flex-col gap-6 pt-2 pb-[max(28px,env(safe-area-inset-bottom))]">
      <header>
        <h1 className="display text-[40px] sm:text-[52px] lg:text-[64px]">{issueTitle(issue)}</h1>
        <p className="mt-2 text-[14px] font-semibold text-muted">
          {issue.published ? "Published" : "Draft"}. {pending.length} waiting, {approved.length} in the issue.
        </p>
      </header>

      {issue.published ? (
        <p className="rounded-[22px] border border-line bg-card p-4 text-[14px] font-semibold text-muted">
          Letters are closed now that it&apos;s out. Take it down to let more in.
        </p>
      ) : (
        <InviteTicket issue={issue} printing={printing} />
      )}

      <ButtonLink href={readPath(issue.slug)} variant="ink" size="lg" block arrow>
        Open the flipbook
      </ButtonLink>

      <FilterTabs
        label="Manage the issue"
        value={tab}
        onChange={(id) => setTab(id as Tab)}
        options={[
          { id: "letters", label: `Letters (${submissions.length})` },
          { id: "sections", label: `Sections (${sections.length})` },
          { id: "cover", label: "Cover & intro" },
        ]}
      />

      {error && (
        <p role="alert" className="-mt-2 text-[13px] font-bold text-pop">
          {error}
        </p>
      )}

      {tab === "letters" && (
        <div className="flex flex-col gap-7">
          {submissions.length === 0 && (
            <div className="rounded-[22px] border border-dashed border-line-strong p-5">
              <h2 className="text-[18px] font-extrabold tracking-[-0.02em]">No letters yet.</h2>
              <p className="mt-1.5 text-[14px] font-medium text-muted">
                Send the link to the group chat. Letters land here first, and nothing goes in the magazine until you put it in.
              </p>
            </div>
          )}
          <Group title="WAITING" count={pending.length}>
            {pending.map((s) => card(s))}
          </Group>
          <Group title="IN THE ISSUE" count={approved.length}>
            {groups.map((g, gi) =>
              g.items.length === 0 ? null : (
                <div key={g.id ?? "none"} className="flex flex-col gap-3">
                  {sections.length > 0 && <span className="text-[13px] font-extrabold">{g.name}</span>}
                  {g.items.map((s, i) => card(s, { index: i, count: g.items.length, onMove: (dir) => move(gi, i, dir) }))}
                </div>
              ),
            )}
          </Group>
          <Group title="HIDDEN" count={hidden.length}>
            {hidden.map((s) => card(s))}
          </Group>
        </div>
      )}

      {tab === "sections" && <SectionsTab data={data} patch={patch} attempt={attempt} />}

      {tab === "cover" && (
        <CoverTab
          key={issue.id}
          issue={issue}
          url={issue.coverPhotoPath ? urls[issue.coverPhotoPath] : undefined}
          onSaved={(next, newUrls) => {
            patch((d) => ({ ...d, issue: { ...d.issue, ...next } }));
            if (newUrls) setUrls((u) => ({ ...u, ...newUrls }));
          }}
        />
      )}

      <PublishBar
        issue={issue}
        onChange={(published) => patch((d) => ({ ...d, issue: { ...d.issue, published } }))}
        preview={
          <PdfButton
            pages={pages}
            meta={issueMeta(issue)}
            urls={urls}
            watermark={!issue.published}
            label={issue.published ? "Download PDF" : "Preview PDF"}
          />
        }
      />

      <div className="flex justify-center">
        <TwoTap
          label="Delete this issue"
          confirm="Tap again to delete it all"
          onConfirm={() =>
            attempt(async () => {
              await deleteIssue(issue);
              router.push("/cover-story");
            }, "Couldn't delete the issue. Try again.")
          }
        />
      </div>
    </div>
  );
}

type Patch = (fn: (d: OwnIssue) => OwnIssue) => void;
type Attempt = (work: () => Promise<unknown>, message: string) => Promise<void>;

function SectionsTab({ data, patch, attempt }: { data: OwnIssue; patch: Patch; attempt: Attempt }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const { issue, sections } = data;

  async function add(e: FormEvent) {
    e.preventDefault();
    const clean = name.trim();
    if (!clean || sections.length >= SECTIONS_CAP) return;
    setBusy(true);
    await attempt(async () => {
      const s = await addSection(issue.id, clean, sections.length);
      patch((d) => ({ ...d, sections: [...d.sections, s] }));
      setName("");
    }, "Couldn't add that section. Try again.");
    setBusy(false);
  }

  function move(i: number, dir: -1 | 1) {
    const next = [...sections];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    const sorted = next.map((s, sort) => ({ ...s, sort }));
    patch((d) => ({ ...d, sections: sorted }));
    attempt(() => saveSectionOrder(sorted.map((s) => s.id)), "Couldn't save the order. Try again.");
  }

  function rename(s: Section, value: string) {
    const clean = value.trim();
    if (!clean || clean === s.name) return;
    patch((d) => ({ ...d, sections: d.sections.map((x) => (x.id === s.id ? { ...x, name: clean } : x)) }));
    attempt(() => renameSection(s.id, clean), "Couldn't rename it. Try again.");
  }

  function remove(s: Section) {
    patch((d) => ({
      ...d,
      sections: d.sections.filter((x) => x.id !== s.id),
      submissions: d.submissions.map((x) => (x.sectionId === s.id ? { ...x, sectionId: null } : x)),
    }));
    attempt(() => removeSection(s.id), "Couldn't remove it. Try again.");
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[14px] font-medium text-muted">Friends pick one when they write. Each gets its own divider page, in this order.</p>
      <ul className="flex flex-col gap-2">
        <AnimatePresence initial={false}>
          {sections.map((s, i) => (
            <motion.li
              key={s.id}
              layout
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={settle}
              className="flex items-center gap-1 rounded-[18px] border border-line bg-white py-1 pr-1 pl-3"
            >
              <span className="w-6 shrink-0 text-[13px] font-black text-muted">{String(i + 1).padStart(2, "0")}</span>
              <input
                aria-label={`Section ${i + 1} name`}
                defaultValue={s.name}
                maxLength={SECTION_MAX}
                onBlur={(e) => rename(s, e.target.value)}
                className="min-h-11 min-w-0 flex-1 bg-transparent text-[15px] font-bold focus:outline-none"
              />
              <MoveButtons index={i} count={sections.length} onMove={(dir) => move(i, dir)} name={s.name} />
              <TwoTap label="Remove" confirm="Sure?" onConfirm={() => remove(s)} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {sections.length < SECTIONS_CAP ? (
        <form onSubmit={add} className="flex gap-2">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={SECTION_MAX}
            placeholder="The work crew"
            aria-label="New section name"
          />
          <Button type="submit" variant="ink" size="md" disabled={busy || !name.trim()}>
            Add
          </Button>
        </form>
      ) : (
        <p className="text-[13px] font-semibold text-muted">That&apos;s the most sections an issue can have.</p>
      )}
    </div>
  );
}

function CoverTab({
  issue,
  url,
  onSaved,
}: {
  issue: Issue;
  url?: string;
  onSaved: (next: Partial<Issue>, urls?: Record<string, string>) => void;
}) {
  const [honoree, setHonoree] = useState(issue.honoree);
  const [occasion, setOccasion] = useState(issue.occasion);
  const [coverLines, setCoverLines] = useState(issue.coverLines ?? "");
  const [intro, setIntro] = useState(issue.introLetter ?? "");
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const previewRef = useRef(preview);

  useEffect(() => {
    previewRef.current = preview;
  });

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    [],
  );

  async function pick(file: File) {
    setError(null);
    if (preview) URL.revokeObjectURL(preview);
    const local = URL.createObjectURL(file);
    setPreview(local);
    try {
      const path = await setCoverPhoto(issue, file);
      onSaved({ coverPhotoPath: path }, { [path]: local });
    } catch {
      setError("The cover photo didn't upload. Try again.");
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!honoree.trim()) {
      setError("Who's it for? Add a name.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const next = { honoree: honoree.trim(), occasion, coverLines: coverLines.trim() || null, introLetter: intro.trim() || null };
      await updateIssue(issue.id, next);
      onSaved(next);
      setSaved((n) => n + 1);
    } catch {
      setError("Couldn't save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <Label>
        WHO&apos;S IT FOR?
        <Input value={honoree} onChange={(e) => setHonoree(e.target.value)} maxLength={HONOREE_MAX} required />
      </Label>
      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-bold tracking-[0.14em] text-muted">THE OCCASION</span>
        <OccasionChips value={occasion} onChange={setOccasion} />
      </div>
      <div className="flex items-stretch gap-3">
        <CoverPicker url={preview ?? url ?? null} onPick={pick} />
        <Label className="flex-1">
          COVER LINES
          <Textarea
            value={coverLines}
            onChange={(e) => setCoverLines(e.target.value)}
            maxLength={COVER_LINES_MAX}
            className="flex-1 px-3 py-2.5 text-[13px] leading-[1.45]"
          />
        </Label>
      </div>
      <Label>
        <span className="flex justify-between">
          YOUR INTRO LETTER
          <span className="tracking-normal tabular-nums">
            {intro.length}/{INTRO_MAX}
          </span>
        </span>
        <Textarea
          value={intro}
          onChange={(e) => setIntro(e.target.value)}
          maxLength={INTRO_MAX}
          rows={7}
          placeholder="A few words from you. It's the first page after the cover."
          className="text-[14px] leading-[1.6] font-medium"
        />
      </Label>
      {error && (
        <p role="alert" className="text-[13px] font-bold text-pop">
          {error}
        </p>
      )}
      <div className="flex items-center gap-3">
        <Button type="submit" variant="ink" size="md" disabled={busy}>
          {busy ? "Saving…" : "Save"}
        </Button>
        {saved > 0 && <Stamp key={saved}>Saved</Stamp>}
      </div>
    </form>
  );
}
