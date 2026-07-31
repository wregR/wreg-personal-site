const STORAGE_KEY = "wreg-personal-site-content-v1";

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function readContent() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.site?.schemaVersion === 3 && Array.isArray(parsed.minecraft?.sections)) return parsed;
    }
    return clone(window.WREG_SITE_CONTENT);
  } catch (error) {
    console.warn("本地资料读取失败，已使用项目默认内容。", error);
    return clone(window.WREG_SITE_CONTENT);
  }
}

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = value;
  return node;
}

function renderIntroduction(profile) {
  document.getElementById("profileTitle").textContent = profile.title;
  document.getElementById("profilePositioning").textContent = profile.positioning;
  const container = document.getElementById("profileIntroduction");
  container.replaceChildren(...profile.introduction.map((paragraph) => element("p", "", paragraph)));
}

function renderProfileSections(sections) {
  const container = document.getElementById("profileSections");
  container.replaceChildren(...sections.map((section) => {
    const wrapper = element("section", "profile-section content-shell");
    const heading = element("header", "profile-section-heading");
    heading.append(element("span", "section-number", section.number), element("h2", "", section.title));
    const grid = element("div", "profile-block-grid");
    section.blocks.forEach((block) => {
      const article = element("article", "profile-block");
      article.append(element("h3", "", block.title));
      (block.paragraphs || []).forEach((paragraph) => article.append(element("p", "", paragraph)));
      if (block.bullets?.length) {
        const list = element("ul", "profile-list");
        block.bullets.forEach((item) => list.append(element("li", "", item)));
        article.append(list);
      }
      grid.append(article);
    });
    wrapper.append(heading, grid);
    return wrapper;
  }));
}

function renderTags(tags) {
  const container = document.getElementById("profileTags");
  container.replaceChildren(...tags.map((tag) => element("span", "profile-tag", tag)));
}

function renderFooterLinks(links) {
  const container = document.getElementById("footerLinks");
  container.replaceChildren(...links.map((item) => {
    const link = element("a", "", item.label);
    link.href = item.url;
    link.target = "_blank";
    link.rel = "noreferrer";
    return link;
  }));
}

function createCarousel(works) {
  const track = document.getElementById("carouselTrack");
  const progress = document.getElementById("carouselProgress");
  const slides = works.map((work, index) => {
    const slide = element("div", "carousel-slide");
    const image = document.createElement("img");
    image.src = work.image;
    image.alt = `Minecraft红石作品渲染图 ${index + 1}`;
    image.decoding = "async";
    if (index > 1) image.loading = "lazy";
    slide.append(image);
    return slide;
  });
  if (!slides.length) return;
  const loopClones = slides.slice(0, Math.min(5, slides.length)).map((slide) => slide.cloneNode(true));
  track.replaceChildren(...slides, ...loopClones);
  progress.replaceChildren(...slides.map(() => element("span", "")));

  let index = 0;
  let timer = 0;
  let paused = false;
  const dots = [...progress.children];

  function visibleCount() {
    if (window.matchMedia("(max-width: 640px)").matches) return 2;
    if (window.matchMedia("(max-width: 900px)").matches) return 3;
    return 5;
  }

  function show(next, animated = true) {
    track.classList.toggle("without-transition", !animated);
    track.style.transform = `translate3d(${-next * (100 / visibleCount())}%, 0, 0)`;
    dots.forEach((dot, dotIndex) => dot.classList.toggle("is-active", dotIndex === next % slides.length));
    index = next;
  }

  function advance() {
    if (!paused) show(index + 1, true);
  }

  function start() {
    window.clearInterval(timer);
    timer = window.setInterval(advance, 5200);
  }

  track.addEventListener("transitionend", () => {
    if (index === slides.length) {
      show(0, false);
      requestAnimationFrame(() => track.classList.remove("without-transition"));
    }
  });
  window.addEventListener("resize", () => show(index, false));
  const carousel = document.querySelector(".work-carousel");
  carousel.addEventListener("mouseenter", () => { paused = true; });
  carousel.addEventListener("mouseleave", () => { paused = false; });
  document.addEventListener("visibilitychange", () => {
    paused = document.hidden;
    if (!document.hidden) start();
  });
  show(0, false);
  start();
}

const content = readContent();
document.title = content.site.title;
document.querySelector('meta[name="description"]').content = content.site.description;
renderIntroduction(content.minecraft);
renderProfileSections(content.minecraft.sections);
renderTags(content.minecraft.tags);
renderFooterLinks(content.links);
createCarousel(content.works);
