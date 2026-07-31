import { randomUUID } from "node:crypto";
import { authorizeAdmin } from "./_shared/auth.mts";
import { methodNotAllowed, json } from "./_shared/response.mts";
import { type ArchiveWork, readWorks, writeWorks } from "./_shared/stores.mts";

const text = (value: unknown, limit: number) =>
  typeof value === "string" ? value.trim().slice(0, limit) : "";

const list = (value: unknown, itemLimit: number, countLimit: number) =>
  Array.isArray(value)
    ? value.map((item) => text(item, itemLimit)).filter(Boolean).slice(0, countLimit)
    : [];

function cleanWork(input: unknown): ArchiveWork | null {
  if (!input || typeof input !== "object") return null;
  const source = input as Record<string, unknown>;
  const title = text(source.title, 120);
  const category = text(source.category, 80);
  if (!title || !category) return null;

  return {
    id: text(source.id, 120) || randomUUID(),
    title,
    category,
    tags: list(source.tags, 40, 20),
    summary: text(source.summary, 500),
    intro: text(source.intro, 6000),
    stats: list(source.stats, 120, 30),
    image: text(source.image, 1000),
    download: text(source.download, 1000),
  };
}

export default async (request: Request) => {
  const denied = authorizeAdmin(request);
  if (denied) return denied;

  try {
    const works = await readWorks();

    if (request.method === "GET") return json({ works });

    if (request.method === "POST") {
      const work = cleanWork(await request.json().catch(() => null));
      if (!work) return json({ error: "作品名称和分类不能为空。" }, 400);

      const existingIndex = works.findIndex((item) => item.id === work.id);
      if (existingIndex >= 0) works[existingIndex] = work;
      else works.unshift(work);

      await writeWorks(works);
      return json({ work, works }, existingIndex >= 0 ? 200 : 201);
    }

    if (request.method === "DELETE") {
      const id = new URL(request.url).searchParams.get("id")?.trim();
      if (!id) return json({ error: "缺少作品编号。" }, 400);
      const nextWorks = works.filter((work) => work.id !== id);
      if (nextWorks.length === works.length) return json({ error: "没有找到这个作品。" }, 404);
      await writeWorks(nextWorks);
      return json({ works: nextWorks });
    }

    return methodNotAllowed(["GET", "POST", "DELETE"]);
  } catch (error) {
    console.error("Unable to update archive works", error);
    return json({ error: "档案馆后台操作失败。" }, 500);
  }
};

export const config = { path: "/api/admin/works" };

