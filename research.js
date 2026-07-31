const STORAGE_KEY = "wreg-personal-site-content-v1";

function readContent() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.site?.schemaVersion === 3 && parsed.research && parsed.identity) return parsed;
    }
    return JSON.parse(JSON.stringify(window.WREG_SITE_CONTENT));
  } catch {
    return JSON.parse(JSON.stringify(window.WREG_SITE_CONTENT));
  }
}

const content = readContent();
const { identity, research } = content;
document.getElementById("researchTitle").textContent = research.title;
document.getElementById("researchDescription").textContent = research.description;
document.getElementById("researchUniversity").textContent = identity.university;
document.getElementById("researchSchool").textContent = `${identity.school} · ${identity.degree}`;
document.getElementById("researchDirection").textContent = identity.researchDirection;
const email = document.getElementById("researchEmail");
email.href = `mailto:${identity.email}`;
email.textContent = identity.email;
const github = document.getElementById("researchGithub");
github.href = research.githubUrl;
document.getElementById("githubProfileLink").href = research.githubUrl;

const topicGrid = document.getElementById("researchTopics");
topicGrid.replaceChildren(...research.topics.map((topic, index) => {
  const article = document.createElement("article");
  article.className = "research-topic";
  const number = document.createElement("span");
  number.textContent = String(index + 1).padStart(2, "0");
  const title = document.createElement("strong");
  title.textContent = topic;
  article.append(number, title);
  return article;
}));

const projectGrid = document.getElementById("opensourceProjects");
projectGrid.replaceChildren(...research.projects.map((project, index) => {
  const article = document.createElement("article");
  article.className = "opensource-project";

  const header = document.createElement("header");
  const meta = document.createElement("div");
  meta.className = "project-meta";
  const number = document.createElement("span");
  number.textContent = String(index + 1).padStart(2, "0");
  const category = document.createElement("span");
  category.textContent = project.category;
  meta.append(number, category);
  const title = document.createElement("h3");
  title.textContent = project.name;
  header.append(meta, title);

  const summary = document.createElement("p");
  summary.textContent = project.summary;

  const list = document.createElement("ul");
  project.details.forEach((detail) => {
    const item = document.createElement("li");
    item.textContent = detail;
    list.append(item);
  });

  const link = document.createElement("a");
  link.href = project.url;
  link.target = "_blank";
  link.rel = "noreferrer";
  link.textContent = "打开仓库 ↗";
  article.append(header, summary, list, link);
  return article;
}));
