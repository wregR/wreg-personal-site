import { randomUUID } from "node:crypto";
import { authorizeAdmin } from "./_shared/auth.mts";
import { methodNotAllowed, json } from "./_shared/response.mts";
import { filesStore } from "./_shared/stores.mts";

const limits = {
  images: 10 * 1024 * 1024,
  downloads: 50 * 1024 * 1024,
} as const;

function safeFileName(name: string) {
  const cleaned = name
    .normalize("NFKC")
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_")
    .replace(/\s+/g, " ")
    .trim();
  return (cleaned || "file").slice(-160);
}

export default async (request: Request) => {
  if (request.method !== "POST") return methodNotAllowed(["POST"]);
  const denied = authorizeAdmin(request);
  if (denied) return denied;

  try {
    const form = await request.formData();
    const kind = form.get("kind");
    const file = form.get("file");
    if (kind !== "images" && kind !== "downloads") {
      return json({ error: "文件类型无效。" }, 400);
    }
    if (!(file instanceof File)) return json({ error: "没有收到上传文件。" }, 400);
    if (file.size <= 0 || file.size > limits[kind]) {
      return json({ error: `文件大小不能超过 ${limits[kind] / 1024 / 1024} MB。` }, 413);
    }
    if (kind === "images" && !file.type.startsWith("image/")) {
      return json({ error: "作品封面必须是图片文件。" }, 415);
    }

    const fileName = safeFileName(file.name);
    const objectName = `${Date.now()}-${randomUUID()}-${fileName}`;
    const key = `${kind}/${objectName}`;
    await filesStore().set(key, await file.arrayBuffer(), {
      metadata: {
        contentType: file.type || "application/octet-stream",
        originalName: fileName,
        kind,
      },
    });

    const encodedName = encodeURIComponent(objectName);
    return json({
      url: `/api/files/${kind}/${encodedName}`,
      fileName,
      size: file.size,
    }, 201);
  } catch (error) {
    console.error("Unable to upload archive file", error);
    return json({ error: "文件上传失败。" }, 500);
  }
};

export const config = { path: "/api/admin/upload" };

