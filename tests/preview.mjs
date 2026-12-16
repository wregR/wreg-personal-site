import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { once } from "node:events";

export async function preview(run) {
  await mkdir("output/playwright", { recursive: true });
  const server = spawn(process.execPath, ["local-server.mjs", "--dist"], {
    env: { ...process.env, WREG_SITE_PORT: "0" }, windowsHide: true
  });
  let browser;
  try {
    server.stderr.pipe(process.stderr);
    const [message] = await Promise.race([
      once(server.stdout, "data"),
      once(server, "exit").then(() => { throw Error("Preview server stopped"); })
    ]);
    const baseURL = String(message).trim().split(" ").at(-1);
    const channel = process.env.BROWSER_CHANNEL || (process.platform === "win32" ? "msedge" : "chrome");
    browser = await chromium.launch({ channel, headless: true, args: ["--mute-audio"] });
    await run(browser, baseURL);
  } finally {
    server.kill();
    await browser?.close();
  }
}
