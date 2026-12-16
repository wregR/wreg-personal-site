import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { publicFiles, isAsset } from "./scripts/public-files.mjs";
import github from "./netlify/functions/github.mjs";
import videos from "./netlify/functions/videos.mjs";

const port = Number(process.env.WREG_SITE_PORT || 4177);
const origin = "http://127.0.0.1:" + port;
const root = new URL(process.argv.includes("--dist") ? "./dist/" : "./", import.meta.url);
const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".txt": "text/plain; charset=utf-8", ".xml": "application/xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"
};
const feeds = { "/api/github": github, "/api/videos": videos };
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, origin);
    if (url.origin !== origin || !["GET", "HEAD"].includes(req.method)) {
      res.writeHead(405).end(); return;
    }
    if (feeds[url.pathname]) {
      const response = await feeds[url.pathname](new Request(url));
      res.writeHead(response.status, Object.fromEntries(response.headers)).end(await response.text());
      return;
    }
    if (url.pathname === "/scripts/archive-examples.js" && !process.argv.includes("--dist")) {
      const body = await readFile(new URL("scripts/archive-examples.js", root));
      res.writeHead(200, { "Content-Type": types[".js"] }).end(body);
      return;
    }
    if (url.pathname === "/api/works") {
      // Local preview has no credentials and does not write to Blobs.
      res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ works: [], local: !process.argv.includes("--dist") }));
      return;
    }
    const path = decodeURIComponent(url.pathname).slice(1);
    let file = path || "index.html";
    if (!extname(file)) file += ".html";
    if (!publicFiles.includes(file) && !isAsset(file)) throw Error("Unknown file");
    const body = await readFile(new URL(file, root));
    res.writeHead(200, { "Content-Type": types[extname(file)] || "application/octet-stream" }).end(body);
  } catch {
    const fallback = await readFile(new URL("404.html", root)).catch(() => "页面或文件不存在");
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" }).end(fallback);
  }
}).listen(port, "127.0.0.1", function () {
  console.log("wreg http://127.0.0.1:" + this.address().port + "/");
});
