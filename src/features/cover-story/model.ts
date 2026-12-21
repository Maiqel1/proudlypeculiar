export type Occasion = "farewell" | "birthday" | "wedding" | "love-story" | "other";

export const OCCASIONS: { id: Occasion; label: string }[] = [
  { id: "farewell", label: "Farewell" },
  { id: "birthday", label: "Birthday" },
  { id: "wedding", label: "Wedding" },
  { id: "love-story", label: "Love story" },
  { id: "other", label: "Just because" },
];

export const HONOREE_MAX = 80;
export const COVER_LINES_MAX = 200;
export const INTRO_MAX = 3000;
export const NAME_MAX = 60;
export const LETTER_MAX = 3000;
export const PHOTOS_MAX = 3;
export const SECTION_MAX = 60;
export const SECTIONS_CAP = 8;
export const SUBMISSIONS_CAP = 150;

export type Issue = {
  id: string;
  slug: string;
  honoree: string;
  occasion: Occasion;
  coverLines: string | null;
  coverPhotoPath: string | null;
  introLetter: string | null;
  inviteToken: string;
  unlocked: boolean;
  published: boolean;
  createdAt: string;
};

export type Section = { id: string; name: string; sort: number };

export type SubmissionStatus = "pending" | "approved" | "hidden";

export type Submission = {
  id: string;
  sectionId: string | null;
  name: string;
  letter: string;
  photoPaths: string[];
  status: SubmissionStatus;
  sort: number;
  createdAt: string;
};

export type IssueRow = {
  id: string;
  slug: string;
  honoree: string;
  occasion: Occasion;
  cover_lines: string | null;
  cover_photo_path: string | null;
  intro_letter: string | null;
  invite_token?: string;
  unlocked?: boolean;
  published: boolean;
  created_at: string;
};

export type SectionRow = { id: string; name: string; sort: number };

export type SubmissionRow = {
  id: string;
  section_id: string | null;
  name: string;
  letter: string;
  photo_paths: string[] | null;
  status: SubmissionStatus;
  sort: number;
  created_at: string;
};

export const ISSUE_COLUMNS =
  "id, slug, honoree, occasion, cover_lines, cover_photo_path, intro_letter, invite_token, unlocked, published, created_at";
export const PUBLIC_ISSUE_COLUMNS = "id, slug, honoree, occasion, cover_lines, cover_photo_path, intro_letter, published, created_at";
export const SECTION_COLUMNS = "id, name, sort";
export const SUBMISSION_COLUMNS = "id, section_id, name, letter, photo_paths, status, sort, created_at";

export function toIssue(r: IssueRow): Issue {
  return {
    id: r.id,
    slug: r.slug,
    honoree: r.honoree,
    occasion: r.occasion,
    coverLines: r.cover_lines,
    coverPhotoPath: r.cover_photo_path,
    introLetter: r.intro_letter,
    inviteToken: r.invite_token ?? "",
    unlocked: r.unlocked ?? r.published,
    published: r.published,
    createdAt: r.created_at,
  };
}

export function toSection(r: SectionRow): Section {
  return { id: r.id, name: r.name, sort: r.sort };
}

export function toSubmission(r: SubmissionRow): Submission {
  return {
    id: r.id,
    sectionId: r.section_id,
    name: r.name,
    letter: r.letter,
    photoPaths: r.photo_paths ?? [],
    status: r.status,
    sort: r.sort,
    createdAt: r.created_at,
  };
}

export function isOccasion(v: unknown): v is Occasion {
  return typeof v === "string" && OCCASIONS.some((o) => o.id === v);
}

export function occasionLabel(o: Occasion) {
  return OCCASIONS.find((x) => x.id === o)?.label ?? "Just because";
}

export function firstName(honoree: string) {
  return honoree.trim().split(/\s+/)[0] ?? honoree;
}

export function possessive(name: string) {
  return /s$/i.test(name) ? `${name}'` : `${name}'s`;
}

export function issueYear(issue: Pick<Issue, "createdAt">) {
  return new Date(issue.createdAt).getFullYear();
}

export function issueTitle(issue: Pick<Issue, "honoree">) {
  return `The ${firstName(issue.honoree)} issue`;
}

export function issueKicker(issue: Pick<Issue, "honoree" | "occasion" | "createdAt">) {
  const occasion = issue.occasion === "other" ? "" : ` · ${occasionLabel(issue.occasion).toUpperCase()}`;
  return `THE ${firstName(issue.honoree).toUpperCase()} ISSUE${occasion} ${issueYear(issue)}`;
}

export function writingFor(issue: Pick<Issue, "honoree" | "occasion">) {
  const who = possessive(firstName(issue.honoree));
  return issue.occasion === "other" ? `${who} issue` : `${who} ${occasionLabel(issue.occasion).toLowerCase()} issue`;
}

export function slugBase(honoree: string) {
  const base = honoree
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30)
    .replace(/-+$/g, "");
  return base || "issue";
}

export function makeSlug(honoree: string, occasion: Occasion) {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  const tail = Array.from(bytes, (b) => (b % 36).toString(36)).join("");
  return `${slugBase(honoree)}-${occasion}-${tail}`;
}

export const invitePath = (token: string) => `/cover-story/i/${token}`;
export const organiserPath = (slug: string) => `/cover-story/${slug}`;
export const readPath = (slug: string) => `/cover-story/${slug}/read`;
