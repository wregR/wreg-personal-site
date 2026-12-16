import { readFile, writeFile, mkdir } from "node:fs/promises";
import sharp from "sharp";
import { publicRepositories } from "../content/github.mjs";
import { publicVideos } from "../netlify/functions/_shared/videos.mjs";

// Optional refresh of the bundled fallback, never part of deployment or CI.
const offline = process.argv.includes("--from-export");
const read = async path => Response.json(JSON.parse(await readFile(path, "utf8")));
const signal = AbortSignal.timeout(45000);
let page = 0;
const github = process.argv.includes("--videos-only") ? null :
  await publicRepositories(offline ? () => read("output/gh.txt") : fetch, signal);
const videos = await publicVideos(offline ? () => read("output/page" + (++page) + ".json") : fetch, signal);
const save = (name, data) => writeFile("content/" + name + ".js",
  "window.WREG_" + name.toUpperCase() + " = " + JSON.stringify(data, null, 2) + ";\n");
if (github) await save("repos", github);
await save("videos", videos);
if (github) console.log(github.items.length + " repositories");
console.log(videos.items.length + " uploads");

if (process.argv.includes("--covers")) {
  await mkdir("assets/covers", { recursive: true });
  const chosen = new Set([...videos.items.slice(0, 15).map(v => v.id),
    "BV1TaXYY1EnC", "BV1hN411a781", "BV1ap421Z7g1", "BV1hj411j7Qs", "BV1YZ421M7Kn",
    "BV1HFPxeCE4m", "BV1gs411T7VD", "BV15H4y1h7zX", "BV1RvWmzTEZy"]);
  const covers = {};
  const queue = videos.items.filter(v => chosen.has(v.id) && v.cover);
  async function next() {
    while (queue.length) {
      const v = queue.shift();
      try {
        const response = await fetch(v.cover, { signal: AbortSignal.timeout(14000), redirect: "error" });
        if (!response.ok) throw Error(String(response.status));
        const filename = "assets/covers/" + v.id + ".webp";
        await sharp(await response.arrayBuffer()).resize({ width: 768, withoutEnlargement: true })
          .webp({ quality: 86 }).toFile(filename);
        covers[v.id] = v.cover;
      } catch (error) {
        console.warn("Skipped", v.id, error.message, error.cause?.code || "");
      }
    }
  }
  await Promise.all([next(), next(), next()]);
  console.log(Object.keys(covers).length + " covers");
  if (Object.keys(covers).length) await save("covers", Object.fromEntries(Object.entries(covers).sort()));
}
