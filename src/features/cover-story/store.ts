"use client";

import { currentUserId } from "@/features/auth/session";
import { uid } from "@/lib/id";
import { extensionFor, prepareImage } from "@/lib/images";
import { removeFiles, signedUrls, uploadFile } from "@/lib/storage";
import { browserClient } from "@/lib/supabase/client";
import {
  ISSUE_COLUMNS,
  SECTION_COLUMNS,
  SUBMISSION_COLUMNS,
  makeSlug,
  toIssue,
  toSection,
  toSubmission,
  type Issue,
  type IssueRow,
  type Occasion,
  type Section,
  type SectionRow,
  type Submission,
  type SubmissionRow,
  type SubmissionStatus,
} from "./model";

export type OwnIssue = { issue: Issue; sections: Section[]; submissions: Submission[] };

function sb() {
  const c = browserClient();
  if (!c) throw new Error("Cover Story isn't switched on yet.");
  return c;
}

export async function listMyIssues(): Promise<Issue[]> {
  const userId = currentUserId();
  if (!userId) return [];
  const { data, error } = await sb().from("issues").select(ISSUE_COLUMNS).eq("owner_id", userId).order("created_at", { ascending: false });
  if (error) throw error;
  return (data as IssueRow[]).map(toIssue);
}

export async function createIssue(input: { honoree: string; occasion: Occasion; coverLines: string }): Promise<Issue> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const { data, error } = await sb()
      .from("issues")
      .insert({
        slug: makeSlug(input.honoree, input.occasion),
        honoree: input.honoree.trim(),
        occasion: input.occasion,
        cover_lines: input.coverLines.trim() || null,
      })
      .select(ISSUE_COLUMNS)
      .single();
    if (!error) return toIssue(data as IssueRow);
    if (error.code !== "23505") throw error;
  }
  throw new Error("Couldn't make the issue. Try again.");
}

export async function loadOwnIssue(slug: string): Promise<OwnIssue | null> {
  const userId = currentUserId();
  if (!userId) return null;
  const { data, error } = await sb().from("issues").select(ISSUE_COLUMNS).eq("slug", slug).eq("owner_id", userId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const issue = toIssue(data as IssueRow);
  const [sections, submissions] = await Promise.all([
    sb().from("issue_sections").select(SECTION_COLUMNS).eq("issue_id", issue.id).order("sort"),
    sb().from("submissions").select(SUBMISSION_COLUMNS).eq("issue_id", issue.id).order("sort").order("created_at"),
  ]);
  if (sections.error) throw sections.error;
  if (submissions.error) throw submissions.error;
  return {
    issue,
    sections: (sections.data as SectionRow[]).map(toSection),
    submissions: (submissions.data as SubmissionRow[]).map(toSubmission),
  };
}

export type IssuePatch = Partial<Pick<Issue, "honoree" | "occasion" | "coverLines" | "coverPhotoPath" | "introLetter" | "published">>;

export async function updateIssue(id: string, patch: IssuePatch) {
  const row: Record<string, unknown> = {};
  if (patch.honoree !== undefined) row.honoree = patch.honoree.trim();
  if (patch.occasion !== undefined) row.occasion = patch.occasion;
  if (patch.coverLines !== undefined) row.cover_lines = patch.coverLines?.trim() || null;
  if (patch.coverPhotoPath !== undefined) row.cover_photo_path = patch.coverPhotoPath;
  if (patch.introLetter !== undefined) row.intro_letter = patch.introLetter?.trim() || null;
  if (patch.published !== undefined) row.published = patch.published;
  const { error } = await sb().from("issues").update(row).eq("id", id);
  if (error) throw error;
}

export async function setCoverPhoto(issue: Issue, file: Blob): Promise<string> {
  const prepared = await prepareImage(file, 1600, 0.84);
  const path = `${issue.id}/cover-${uid()}.${extensionFor(prepared.blob)}`;
  await uploadFile("cover-story", path, prepared.blob);
  await updateIssue(issue.id, { coverPhotoPath: path });
  if (issue.coverPhotoPath) await removeFiles("cover-story", [issue.coverPhotoPath]).catch(() => {});
  return path;
}

export async function deleteIssue(issue: Issue) {
  const { data } = await sb().storage.from("cover-story").list(issue.id, { limit: 1000 });
  const paths = (data ?? []).map((f) => `${issue.id}/${f.name}`);
  const { error } = await sb().from("issues").delete().eq("id", issue.id);
  if (error) throw error;
  await removeFiles("cover-story", paths).catch(() => {});
}

export async function addSection(issueId: string, name: string, sort: number): Promise<Section> {
  const { data, error } = await sb()
    .from("issue_sections")
    .insert({ issue_id: issueId, name: name.trim(), sort })
    .select(SECTION_COLUMNS)
    .single();
  if (error) throw error;
  return toSection(data as SectionRow);
}

export async function renameSection(id: string, name: string) {
  const { error } = await sb().from("issue_sections").update({ name: name.trim() }).eq("id", id);
  if (error) throw error;
}

export async function removeSection(id: string) {
  const { error } = await sb().from("issue_sections").delete().eq("id", id);
  if (error) throw error;
}

export async function saveSectionOrder(ids: string[]) {
  const results = await Promise.all(ids.map((id, sort) => sb().from("issue_sections").update({ sort }).eq("id", id)));
  const failed = results.find((r) => r.error);
  if (failed?.error) throw failed.error;
}

export async function updateSubmission(id: string, patch: { status?: SubmissionStatus; sectionId?: string | null; sort?: number }) {
  const row: Record<string, unknown> = {};
  if (patch.status !== undefined) row.status = patch.status;
  if (patch.sectionId !== undefined) row.section_id = patch.sectionId;
  if (patch.sort !== undefined) row.sort = patch.sort;
  const { error } = await sb().from("submissions").update(row).eq("id", id);
  if (error) throw error;
}

export async function saveSubmissionOrder(ids: string[]) {
  const results = await Promise.all(ids.map((id, sort) => sb().from("submissions").update({ sort }).eq("id", id)));
  const failed = results.find((r) => r.error);
  if (failed?.error) throw failed.error;
}

export async function deleteSubmission(s: Submission) {
  const { error } = await sb().from("submissions").delete().eq("id", s.id);
  if (error) throw error;
  await removeFiles("cover-story", s.photoPaths).catch(() => {});
}

export async function issueUrls(paths: string[]) {
  if (paths.length === 0) return {};
  return signedUrls("cover-story", paths);
}
