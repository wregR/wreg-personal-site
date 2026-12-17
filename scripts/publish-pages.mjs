import { execFileSync } from "node:child_process";
import { existsSync, realpathSync } from "node:fs";
import { resolve } from "node:path";

// Manual maintenance command. No scheduled job, force push, project creation, or checkout of main.
const standalone = !existsSync(resolve("output/pages/.git")) && existsSync(resolve("output/pages"));
const root = resolve(standalone ? "output/publish" : "output/pages");
const remote = "https://github.com/wregR/wreg-personal-site.git";
const publish = process.argv.includes("--publish");
const run = (app, args, capture = false) => execFileSync(app, args, {
  windowsHide: true, encoding: "utf8", stdio: capture ? ["ignore", "pipe", "inherit"] : "inherit",
  env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GCM_INTERACTIVE: "never" }
})?.trim();
const git = (...args) => run("git", ["-c", "safe.directory=" + root.replaceAll("\\", "/"), "-C", root, ...args], true);
if (publish && !existsSync(root)) {
  run("git", ["clone", "--branch", "gh-pages", "--single-branch", remote, root]);
}
function checkTarget() {
  if (!existsSync(resolve(root, ".git")) || realpathSync(root) !== root ||
    git("branch", "--show-current") !== "gh-pages" ||
    git("remote", "get-url", "--push", "origin") !== remote) throw Error("Expected the dedicated gh-pages checkout in output/pages");
}
if (publish) checkTarget();
for (const path of ["scripts/build.mjs", "scripts/pages.mjs", "tests/pages.mjs", "tests/video-pages.mjs"]) {
  const args = publish && standalone ? [path, "--checkout"] : [path];
  run(process.execPath, args);
}
if (publish) {
  checkTarget();
  git("add", "--", ".");
  git("diff", "--cached", "--check");
  if (git("diff", "--cached", "--name-only")) git("commit", "-m", "Refresh public portfolio and video catalogue");
  git("push", "origin", "HEAD:refs/heads/gh-pages");
  console.log("Pushed " + git("rev-parse", "--short", "HEAD") + " to gh-pages");
}
