import { getStore } from "@netlify/blobs";

export const worksStore = () => getStore({ name: "redstone-archive-data", consistency: "strong" });
export const filesStore = () => getStore({ name: "redstone-archive-files", consistency: "strong" });

export type ArchiveWork = {
  id: string;
  title: string;
  category: string;
  tags: string[];
  summary: string;
  intro: string;
  stats: string[];
  image: string;
  download: string;
};

export async function readWorks(): Promise<ArchiveWork[]> {
  const stored = await worksStore().get("works", { type: "json" });
  return Array.isArray(stored) ? (stored as ArchiveWork[]) : [];
}

export async function writeWorks(works: ArchiveWork[]) {
  await worksStore().setJSON("works", works);
}
