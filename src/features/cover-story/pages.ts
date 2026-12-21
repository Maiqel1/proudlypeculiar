import { PAPER } from "@/lib/palette";
import { firstName, issueKicker, issueTitle, type Issue, type Section, type Submission } from "./model";

export const PAGE_RATIO = 148 / 210;

export const M = {
  pad: 0.075,
  folio: 0.022,
  folioBottom: 0.045,
  eyebrow: 0.024,
  name: 0.115,
  body: 0.033,
  bodyLh: 1.55,
  coverTitle: 0.17,
  coverLines: 0.06,
  pill: 0.03,
  sectionNo: 0.34,
  sectionName: 0.13,
  photoBorder: 0.014,
} as const;

export const BUDGET = { first: 740, firstWithPhotos: 410, cont: 820, contWithPhotos: 520 } as const;

const NEWLINE_COST = 38;

export const SECTION_TONES = [PAPER.pink, PAPER.yellow, PAPER.green, PAPER.blue, PAPER.peach] as const;

export type IssueMeta = { title: string; kicker: string; honoree: string; first: string };

type Base = { no: number };

export type CoverPage = Base & { kind: "cover"; photo: string | null; lines: string | null; count: number };
export type IntroPage = Base & { kind: "intro"; body: string; cont: boolean };
export type SectionPage = Base & { kind: "section"; name: string; index: number; letters: number; tone: string };
export type LetterPage = Base & { kind: "letter"; name: string; section: string | null; body: string; photos: string[]; cont: boolean };
export type PhotosPage = Base & { kind: "photos"; name: string; photos: string[] };
export type BlankPage = Base & { kind: "blank" };
export type BackPage = Base & { kind: "back"; names: string[] };

export type Page = CoverPage | IntroPage | SectionPage | LetterPage | PhotosPage | BlankPage | BackPage;

type DistOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
type Draft = DistOmit<Page, "no">;

function cost(token: string) {
  if (!/^\s+$/.test(token)) return token.length;
  const breaks = (token.match(/\n/g) ?? []).length;
  return breaks ? breaks * NEWLINE_COST : 1;
}

export function splitText(text: string, first: number, rest: number): string[] {
  const tokens = text.replace(/\r\n?/g, "\n").trim().split(/(\s+)/).filter(Boolean);
  const chunks: string[] = [];
  let cur = "";
  let used = 0;
  let budget = first;
  for (const token of tokens) {
    const c = cost(token);
    if (used + c > budget && cur.trim()) {
      chunks.push(cur.trim());
      cur = "";
      used = 0;
      budget = rest;
      if (/^\s+$/.test(token)) continue;
    }
    cur += token;
    used += c;
  }
  if (cur.trim()) chunks.push(cur.trim());
  return chunks.length ? chunks : [""];
}

export function textCost(text: string) {
  return text
    .split(/(\s+)/)
    .filter(Boolean)
    .reduce((n, t) => n + cost(t), 0);
}

function letterPages(name: string, section: string | null, letter: string, photos: string[]): Draft[] {
  const chunks = splitText(letter, BUDGET.first, BUDGET.cont);
  const last = chunks.length - 1;
  const roomForPhotos = (last === 0 ? BUDGET.firstWithPhotos : BUDGET.contWithPhotos) >= textCost(chunks[last]);
  const inline = photos.length > 0 && photos.length <= 2 && roomForPhotos;
  const out: Draft[] = chunks.map((body, i) => ({
    kind: "letter",
    name,
    section,
    body,
    photos: inline && i === last ? photos : [],
    cont: i > 0,
  }));
  if (photos.length > 0 && !inline) out.push({ kind: "photos", name, photos: photos.slice(0, 3) });
  return out;
}

export type BookInput = {
  issue: Pick<Issue, "honoree" | "occasion" | "createdAt" | "coverLines" | "coverPhotoPath" | "introLetter">;
  sections: Section[];
  submissions: Submission[];
};

export function issueMeta(issue: BookInput["issue"]): IssueMeta {
  return { title: issueTitle(issue), kicker: issueKicker(issue), honoree: issue.honoree, first: firstName(issue.honoree) };
}

export function inBook(submissions: Submission[]) {
  return submissions.filter((s) => s.status === "approved").sort((a, b) => a.sort - b.sort || a.createdAt.localeCompare(b.createdAt));
}

export function buildPages({ issue, sections, submissions }: BookInput): Page[] {
  const approved = inBook(submissions);
  const ordered = [...sections].sort((a, b) => a.sort - b.sort);
  const known = new Set(ordered.map((s) => s.id));
  const drafts: Draft[] = [];

  drafts.push({ kind: "cover", photo: issue.coverPhotoPath, lines: issue.coverLines?.trim() || null, count: approved.length });

  const intro = issue.introLetter?.trim();
  if (intro) {
    splitText(intro, BUDGET.first, BUDGET.cont).forEach((body, i) => drafts.push({ kind: "intro", body, cont: i > 0 }));
  }

  for (const s of approved.filter((x) => !x.sectionId || !known.has(x.sectionId))) {
    drafts.push(...letterPages(s.name, null, s.letter, s.photoPaths));
  }

  let index = 0;
  for (const section of ordered) {
    const letters = approved.filter((x) => x.sectionId === section.id);
    if (letters.length === 0) continue;
    drafts.push({
      kind: "section",
      name: section.name,
      index: index + 1,
      letters: letters.length,
      tone: SECTION_TONES[index % SECTION_TONES.length],
    });
    index += 1;
    for (const s of letters) drafts.push(...letterPages(s.name, section.name, s.letter, s.photoPaths));
  }

  if ((drafts.length + 1) % 2 === 1) drafts.push({ kind: "blank" });
  drafts.push({ kind: "back", names: approved.map((s) => s.name) });

  return drafts.map((d, no) => ({ ...d, no }) as Page);
}

export function photoPaths(pages: Page[]) {
  const out = new Set<string>();
  for (const p of pages) {
    if (p.kind === "cover" && p.photo) out.add(p.photo);
    if (p.kind === "letter" || p.kind === "photos") p.photos.forEach((x) => out.add(x));
  }
  return [...out];
}

export function pageLabel(p: Page) {
  switch (p.kind) {
    case "cover":
      return "Cover";
    case "intro":
      return p.cont ? "Intro, cont." : "Intro letter";
    case "section":
      return `Section: ${p.name}`;
    case "letter":
      return p.cont ? `${p.name}, cont.` : `${p.name} · p${p.no}`;
    case "photos":
      return `${p.name}'s photos`;
    case "blank":
      return "For the hugs";
    case "back":
      return "Back cover";
  }
}

export function pageTone(p: Page) {
  switch (p.kind) {
    case "cover":
      return "#1A2150";
    case "back":
      return "#0B1026";
    case "section":
      return p.tone;
    case "photos":
    case "blank":
      return PAPER.cream;
    default:
      return "#FFFFFF";
  }
}

export function friendsLine(count: number) {
  if (count === 0) return "Letters inside";
  if (count === 1) return "1 friend tells all";
  return `${count} friends tell all`;
}

export function madeByLine(count: number) {
  return count === 1 ? "1 person." : `${count} people.`;
}

export function photoTone(path: string) {
  let h = 0;
  for (let i = 0; i < path.length; i++) h = (h * 31 + path.charCodeAt(i)) >>> 0;
  const tones = [PAPER.pink, PAPER.yellow, PAPER.blue, PAPER.green, PAPER.peach];
  return tones[h % tones.length];
}

export const PHOTO_TILT = [-3, 2.5, -1.5];
