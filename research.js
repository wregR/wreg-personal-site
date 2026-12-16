(() => {
  const { research, identity } = content;
  $("#researchTitle").textContent = research.title;
  $("#researchDescription").textContent = research.description;
  $("#affiliation").textContent = [identity.university, identity.school, identity.degree].join(" · ");
  if (identity.researchDirection !== research.title) $("#affiliation").append(" · " + identity.researchDirection);
  $("#researchEmail").textContent = identity.email;
  $("#researchEmail").href = "mailto:" + identity.email;
  research.topics.forEach((topic, i) => {
    const article = make("article");
    const heading = make("h2", "", topic);
    heading.prepend(make("span", "mono", two(i + 1)));
    article.append(heading, make("p", "", research.questions?.[i] || ""));
    $("#researchTopics").append(article);
  });
  const publications = research.publications || [];
  const statuses = { preparing: "准备中", submitted: "已投稿", accepted: "已接收", published: "已发表" };
  if (!publications.length) $("#publicationList").append(make("p", "", "暂无公开论文。相关仿真和工具可在上方公开项目中查阅。"));
  for (const p of publications) {
    const item = make("article");
    item.append(make("h3", "", p.title), make("p", "", [statuses[p.status], p.authors?.join("、"), p.venue, p.year].filter(Boolean).join(" · ")));
    for (const [url, label] of [[p.doi && "https://doi.org/" + p.doi, "DOI"], [p.url, "原文"], [p.pdf, "PDF"], [p.code, "代码"]]) {
      if (safeURL(url)) item.append(linkTo(url, label, "more"), " ");
    }
    $("#publicationList").append(item);
  }
})();
