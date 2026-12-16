import sharp from "sharp";
import { mkdir, readdir } from "node:fs/promises";

// Keep the source PNGs. The carousel requests just one compact render at a time.
const dir = "assets/images";
await mkdir(dir + "/web", { recursive: true });
for (const name of await readdir(dir + "/works")) {
  if (!name.endsWith(".png")) continue;
  await sharp(dir + "/works/" + name)
    .resize({ width: 1060, withoutEnlargement: true })
    .webp({ quality: 90, effort: 6 })
    .toFile(dir + "/web/" + name.replace(".png", ".webp"));
}
await sharp(dir + "/hero/dingy-jungle.png")
  .webp({ quality: 83, effort: 6 })
  .toFile(dir + "/web/jungle.webp");
