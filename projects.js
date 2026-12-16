(() => {
  const home = page === "index";
  const { projects, additionalProjects } = content.research;
  const grid = $("#opensourceProjects");
  const search = $("#projectSearch");
  const order = $("#projectOrder");
  const filters = $("#projectFilters");
  const categories = ["全部", "Minecraft", "科研仿真", "工具", "其他"];
  const colors = { Java: "#b07219", JavaScript: "#e2be24", TypeScript: "#3178c6", Python: "#3676a5", HTML: "#e34c26", "C#": "#4e9b37" };
  let mode = "全部", repos = [];
  const idOf = name => window.WREG_REPOS.items.find(item => item.name.toLowerCase() === name.toLowerCase())?.id;
  function annotate(repo) {
    const matches = name => idOf(name) === repo.id || name.toLowerCase() === repo.name.toLowerCase();
    const project = projects.find(p => matches(p.name));
    const extra = Object.keys(additionalProjects).find(matches);
    const [category, summary] = extra ? additionalProjects[extra] : [];
    const label = project?.category || category || repo.language || "开源项目";
    const keywords = [repo.name, repo.description, label, ...(repo.topics || [])].join(" ");
    const group = /科研|无人机|slam|drone|uav/i.test(keywords) ? categories[2] :
      /minecraft|redstone|litemati|储电/i.test(keywords) ? categories[1] :
      /工具|skill|helper|tool/i.test(keywords) ? categories[3] : categories[4];
    const previous = window.WREG_REPOS.items.find(item => item.id === repo.id);
    const changed = !!repo.description && previous && previous.description !== repo.description;
    return { ...repo, group, category: label, summary: changed ? repo.description : project?.summary || summary || repo.description,
      originalSummary: changed ? project?.summary || summary : "",
      details: project?.details || [], url: "https://github.com/wregR/" + repo.name };
  }
  function card(item, historical = false) {
    const article = make("article", "repo");
    if (!home) {
      const flags = [item.category, item.archived && "已归档", item.fork && "Fork"].filter(Boolean);
      article.append(make("div", "repo-type", flags.join(" · ")));
    }
    const h = make("h3");
    if (historical) h.textContent = item.name;
    else {
      const a = linkTo(item.url, item.name);
      a.append(icon("external"));
      h.append(a);
    }
    article.append(h);
    if (item.summary) article.append(make("p", "", item.summary));
    const hasDescription = item.description && item.description !== item.summary;
    if (!home && (item.details?.length || hasDescription || item.originalSummary)) {
      const details = make("details");
      details.append(make("summary", "", item.details?.length ? "项目详情" : "GitHub 简介"));
      if (hasDescription) details.append(make("p", "", item.description));
      if (item.originalSummary) details.append(make("p", "", item.originalSummary));
      if (item.details?.length) {
        const list = make("ul");
        for (const line of item.details) list.append(make("li", "", line));
        details.append(list);
      }
      article.append(details);
    }
    if (!historical) {
      const meta = make("div", "repo-meta");
      if (item.language) {
        const language = make("span", "", item.language);
        const dot = make("i", "lang");
        dot.style.setProperty("--lang", colors[item.language] || "#878787");
        language.prepend(dot);
        meta.append(language);
      }
      const stars = make("span", "", item.stars);
      stars.prepend(icon("star"));
      stars.setAttribute("aria-label", item.stars + " 个星标");
      const time = make("time", "", displayDate(item.pushedAt));
      time.dateTime = item.pushedAt;
      time.title = "最近推送 " + new Date(item.pushedAt).toLocaleString("zh-CN");
      meta.append(stars, time);
      article.append(meta);
    }
    return article;
  }

  function render() {
    const needle = search?.value.trim().toLowerCase() || "";
    const shown = repos.filter(r => (mode === "全部" || mode === r.group) &&
      [r.name, r.language, r.description, r.category, r.summary, r.originalSummary, ...r.details, ...r.topics].join(" ").toLowerCase().includes(needle));
    shown.sort((a, b) => order?.value === "name" ? a.name.localeCompare(b.name) :
      order?.value === "stars" ? b.stars - a.stars : Date.parse(b.pushedAt) - Date.parse(a.pushedAt));
    grid.replaceChildren(...(home ? shown.slice(0, 3) : shown).map(r => card(r)));
    if (!shown.length) grid.append(make("div", "empty", repos.length ? "没有匹配的项目，试试其他关键词或分类。" : "没有公开仓库。"));
    if (!home) {
      for (const b of filters.children) b.setAttribute("aria-pressed", String(b.textContent === mode));
      $("#projectCount").textContent = shown.length + " 个仓库";
      const past = projects.filter(item => !repos.some(r => idOf(item.name) === r.id || item.name.toLowerCase() === r.name.toLowerCase()));
      $("#pastProjects").hidden = !past.length || !!needle || mode !== "全部";
      $("#pastProjects .repos").replaceChildren(...past.map(item => card(item, true)));
    }
  }
  if (!home) {
    for (const label of categories) {
      const b = make("button", "", label);
      b.onclick = () => { mode = label; render(); };
      filters.append(b);
    }
    search.oninput = order.onchange = render;
  }
  let previous;
  syncFeed("github", window.WREG_REPOS, (feed, status) => {
    const serialized = JSON.stringify(feed.items);
    if (serialized !== previous) {
      previous = serialized;
      repos = feed.items.map(annotate);
      render();
    }
    syncLabel($("#repoStatus"), feed, status);
  }, r => Number.isInteger(r?.id) && /^[a-z\d_.-]+$/i.test(r.name) && Array.isArray(r.topics) && Number.isFinite(Date.parse(r.pushedAt)),
  async () => {
    const { publicRepositories } = await import("./content/github.mjs");
    return publicRepositories(fetch, AbortSignal.timeout(12500));
  });
})();
