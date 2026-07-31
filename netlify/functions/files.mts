import { methodNotAllowed, json } from "./_shared/response.mts";
import { filesStore } from "./_shared/stores.mts";

type FileMetadata = {
  contentType?: string;
  originalName?: string;
  kind?: string;
};

function attachmentName(name: string) {
  return encodeURIComponent(name).replace(/[!'()*]/g, (character) =>
    `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

export default async (request: Request) => {
  if (request.method !== "GET") return methodNotAllowed(["GET"]);

  try {
    const pathname = new URL(request.url).pathname;
    const match = pathname.match(/^\/api\/files\/(images|downloads)\/([^/]+)$/);
    if (!match) return json({ error: "文件地址无效。" }, 400);

    const kind = match[1];
    const objectName = decodeURIComponent(match[2]);
    if (!objectName || objectName.includes("/") || objectName.includes("\\")) {
      return json({ error: "文件地址无效。" }, 400);
    }

    const result = await filesStore().getWithMetadata(`${kind}/${objectName}`, { type: "arrayBuffer" });
    if (!result) return json({ error: "文件不存在。" }, 404);

    const metadata = (result.metadata || {}) as FileMetadata;
    const originalName = metadata.originalName || objectName;
    const disposition = kind === "images"
      ? "inline"
      : `attachment; filename*=UTF-8''${attachmentName(originalName)}`;

    return new Response(result.data, {
      headers: {
        "content-type": metadata.contentType || "application/octet-stream",
        "content-disposition": disposition,
        "cache-control": "public, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Unable to read archive file", error);
    return json({ error: "文件暂时无法读取。" }, 500);
  }
};

export const config = { path: "/api/files/*" };

