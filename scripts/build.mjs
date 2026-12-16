import { copyFile, mkdir, readdir, lstat } from "node:fs/promises";
import { dirname } from "node:path";
import { publicFiles, isAsset } from "./public-files.mjs";

const assets = (await readdir("assets", { recursive: true }))
  .map(path => "assets/" + path.replaceAll("\\", "/")).filter(isAsset);
const files = new Set([...publicFiles, ...assets]);
await mkdir("dist", { recursive: true });
// Never copy an unreviewed source, log or private file into a deploy.
for (const path of await readdir("dist", { recursive: true })) {
  const existing = await lstat("dist/" + path);
  if (existing.isSymbolicLink() || (!existing.isDirectory() && !files.has(path.replaceAll("\\", "/")))) {
    throw Error("Unexpected entry in dist: " + path);
  }
}
for (const file of files) {
  const target = "dist/" + file;
  await mkdir(dirname(target), { recursive: true });
  await copyFile(file, target);
}
console.log("Built " + files.size + " files in dist/");
