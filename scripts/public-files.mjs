export const publicFiles = [
  "index.html", "videos.html", "research.html", "archive.html", "404.html",
  "robots.txt", "sitemap.xml", "theme.js", "site.js", "home.js", "home.css",
  "pages.css", "projects.js", "videos.js", "research.js", "app.js",
  "editor.html", "editor.css", "editor.js", "control-center-wreg.html", "styles.css", "admin.css", "admin.js",
  "content/site-content.js", "content/repos.js", "content/videos.js", "content/covers.js",
  "content/github.mjs", "content/video-feed.mjs"
];
export const isAsset = file => /^assets\/[\w./-]+\.(png|webp|svg|jpe?g|avif|woff2)$/i.test(file) &&
  !file.split("/").some(part => !part || part.startsWith("."));
