import type { PhotoRef } from "@/features/photos/store";
import type { Fill } from "./fit";
import { templateById, type Template } from "./templates";

export type SlotFill = Fill & { photo: PhotoRef; pw: number; ph: number };

export type BoardData = {
  templateId: string;
  title: string;
  quote: string;
  fills: Record<string, SlotFill>;
  updatedAt: string;
};

export const TITLE_MAX = 18;
export const QUOTE_MAX = 24;

export function emptyBoard(templateId: string, year: number): BoardData {
  return { templateId, title: `My ${year}`, quote: "", fills: {}, updatedAt: new Date().toISOString() };
}

export function switchTemplate(board: BoardData, next: Template): BoardData {
  const from = templateById(board.templateId);
  const ordered = from.slots.map((s) => board.fills[s.id]).filter((f): f is SlotFill => Boolean(f));
  const fills: Record<string, SlotFill> = {};
  next.slots.forEach((s, i) => {
    const f = ordered[i];
    if (f) fills[s.id] = { ...f, scale: 1, x: 0, y: 0 };
  });
  return { ...board, templateId: next.id, fills, updatedAt: new Date().toISOString() };
}

export function isBlank(board: BoardData) {
  return Object.keys(board.fills).length === 0 && !board.quote.trim();
}

export function pickNewer(local: BoardData, remote: BoardData) {
  if (isBlank(local) && !isBlank(remote)) return remote;
  return local.updatedAt >= remote.updatedAt ? local : remote;
}

export function tape(board: BoardData, slotId: string, photo: { ref: PhotoRef; width: number; height: number }): BoardData {
  const fill: SlotFill = { photo: photo.ref, pw: photo.width, ph: photo.height, scale: 1, x: 0, y: 0 };
  return { ...board, fills: { ...board.fills, [slotId]: fill } };
}

export function slotOf(board: BoardData, ref: PhotoRef): string | null {
  return Object.keys(board.fills).find((id) => board.fills[id].photo.kind === ref.kind && board.fills[id].photo.id === ref.id) ?? null;
}

export function placePhoto(board: BoardData, slotId: string, photo: { ref: PhotoRef; width: number; height: number }): BoardData {
  const from = slotOf(board, photo.ref);
  if (from === slotId) return board;
  const next = tape(board, slotId, photo);
  if (!from) return next;
  const prev = board.fills[slotId];
  return prev ? tape(next, from, { ref: prev.photo, width: prev.pw, height: prev.ph }) : untape(next, from);
}

export function untape(board: BoardData, slotId: string): BoardData {
  const fills = { ...board.fills };
  delete fills[slotId];
  return { ...board, fills };
}

export function filledCount(board: BoardData) {
  const t = templateById(board.templateId);
  return t.slots.filter((s) => board.fills[s.id]).length;
}

export function firstEmptySlot(board: BoardData): string | null {
  const t = templateById(board.templateId);
  return t.slots.find((s) => !board.fills[s.id])?.id ?? null;
}
