import { copyFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { publicFiles, isAsset } from "./public-files.mjs";

// Publish only public pages. The management console stays on the Netlify backend.
const root = process.argv.includes("--checkout") ? "output/publish" : "output/pages";
const base = "https://wregr.github.io/wreg-personal-site";
const production = "https://wreg-personal-site.netlify.app";
const pages = ["index", "archive", "research", "videos"];
const staticFiles = publicFiles.filter(file => !/^(admin|editor|control-center-wreg|styles\.css|robots\.txt)/.test(file));
const assets = (await readdir("dist/assets", { recursive: true }))
  .map(file => "assets/" + file.replaceAll("\\", "/")).filter(isAsset);
const readArchive = async () => {
  if (process.argv.includes("--from-export")) return JSON.parse(await readFile("output/base-works.txt", "utf8"));
  const response = await fetch(production + "/api/works", { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw Error("Could not read the archive: " + response.status);
  return response.json();
};
const { works } = await readArchive();
if (!Array.isArray(works)) throw Error("Invalid public archive");
for (const work of works) {
  for (const key of ["image", "download"]) {
    if (work[key]) work[key] = new URL(work[key], production).href;
  }
}

await mkdir(root, { recursive: true });
await writeFile(root + "/.nojekyll", "");
await mkdir(root + "/content", { recursive: true });
await writeFile(root + "/content/archive.js", "window.WREG_ARCHIVE = " + JSON.stringify({ works }) + ";\n");
for (const file of [...staticFiles, ...assets]) {
  const target = root + "/" + file.replace(/\.mjs$/, ".js");
  await mkdir(dirname(target), { recursive: true });
  if (file.endsWith(".html") || file === "sitemap.xml" || file === "projects.js" || file === "site.js") {
    let doc = await readFile("dist/" + file, "utf8");
    doc = doc.replace('<html lang="zh-CN">', '<html lang="zh-CN" data-host="pages">')
      .replaceAll(production, base).replace("./content/github.mjs", "./content/github.js")
      .replace("./content/video-feed.mjs", "./content/video-feed.js");
    for (const page of pages.slice(1)) {
      doc = doc.replaceAll(base + "/" + page, base + "/" + page + ".html");
    }
    if (file === "archive.html") doc = doc.replace('<script src="app.js">', '<script src="content/archive.js"></script>\n  <script src="app.js">');
    if (file === "404.html") doc = doc.replaceAll('href="/', 'href="/wreg-personal-site/').replaceAll('src="/', 'src="/wreg-personal-site/');
    await writeFile(target, doc);
  } else {
    await copyFile("dist/" + file, target);
  }
}
console.log("Static public edition in " + root + ", " + works.length + " archive records");
