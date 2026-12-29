"use client";

import { pickNewer } from "@/features/board/model";
import { loadLocalBoard, loadRemoteBoard, localBoardYears, saveLocalBoard, saveRemoteBoard } from "@/features/board/store";
import { listLocal, uploadLocalPhoto } from "@/features/photos/store";

type Task = (userId: string) => Promise<void>;

const tasks: Task[] = [];
const ran = new Map<Task, string>();
let chain: Promise<void> = Promise.resolve();

export function onSignInSync(task: Task) {
  if (!tasks.includes(task)) tasks.push(task);
}

async function syncBoards(userId: string) {
  for (const year of await localBoardYears()) {
    try {
      const local = await loadLocalBoard(year);
      if (!local) continue;
      const remote = await loadRemoteBoard(year);
      if (remote && pickNewer(local, remote.data) === remote.data) await saveLocalBoard(year, remote.data);
      else await saveRemoteBoard(year, local, userId);
    } catch {
      continue;
    }
  }
}

async function syncPhotos(userId: string) {
  for (const p of await listLocal()) {
    try {
      await uploadLocalPhoto(p.ref.id, userId);
    } catch {
      continue;
    }
  }
}

onSignInSync(syncBoards);
onSignInSync(syncPhotos);

export function syncDrafts(userId: string): Promise<void> {
  chain = chain.then(async () => {
    for (const task of [...tasks]) {
      if (ran.get(task) === userId) continue;
      try {
        await task(userId);
        ran.set(task, userId);
      } catch {
        continue;
      }
    }
  });
  return chain;
}
