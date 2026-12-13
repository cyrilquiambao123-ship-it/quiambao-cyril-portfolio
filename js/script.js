/* =========================================================
   JSON-Driven Personal Portfolio: script.js
   Loads data/portfolio.json with fetch() and renders every
   section from it. Interactive features:
     1. Mobile navigation drawer
     2. Dark / light theme toggle (dark by default, remembered)
     3. Project category filter (categories come from the JSON)
     4. Live project search
     5. Project details dialog
     6. Scroll-spy active navigation
     7. Back-to-top button
     8. Retry button on the error state
   ========================================================= */
"use strict";

const DATA_URL = "data/portfolio.json"; // relative path: safe on GitHub Pages subpaths
const THEME_KEY = "portfolio-theme";

const state = {
  data: null,
  filter: "All",
  query: "",
  lastOpener: null
};

/* ---------- Small helpers ---------- */
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

/**
 * Create an element. Text is always set with textContent, so nothing
 * in portfolio.json can inject HTML into the page.
 */
function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "className") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key === "dataset") Object.assign(node.dataset, value);
    else node.setAttribute(key, value === true ? "" : String(value));
  }
  for (const child of [].concat(children)) {
    if (child === undefined || child === null || child === false || child === "") continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

const asArray = (value) => (Array.isArray(value) ? value : []);
const isExternal = (url) => /^https?:\/\//i.test(url || "");
const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const hiddenText = (text) => el("span", { className: "visually-hidden", text });

function externalAttrs(url) {
  return isExternal(url) ? { target: "_blank", rel: "noopener noreferrer" } : {};
}

function initialsFrom(info) {
  if (info.initials) return String(info.initials).slice(0, 3);
  const words = String(info.shortName || info.name || "").split(/\s+/).filter((w) => /^[A-Za-z]/.test(w));
  if (!words.length) return "";
  return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase();
}

/* Generic icons (trusted constant strings, never from JSON) */
const ICONS = {
  code: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  repo: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Z M5 17a3 3 0 0 1 3-3h11" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  email: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 7l9 6 9-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  web: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  person: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21a8 8 0 0 1 16 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  phone: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><rect x="7" y="2" width="10" height="20" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11 18h2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  link: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  external: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
};

function icon(name) {
  const span = el("span", { className: "icon", "aria-hidden": "true" });
  span.innerHTML = ICONS[name] || ICONS.link;
  return span;
}

/* =========================================================
   Data loading: fetch + response.ok + response.json + try/catch
   ========================================================= */
const REQUIRED_KEYS = {
  personalInfo: "object",
  socialLinks: "array",
  skills: "array",
  education: "array",
  projects: "array"
};

function validatePortfolio(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error(`${DATA_URL} must contain a single JSON object.`);
  }
  for (const [key, type] of Object.entries(REQUIRED_KEYS)) {
    const value = data[key];
    const ok = type === "array"
      ? Array.isArray(value)
      : value !== null && typeof value === "object" && !Array.isArray(value);
    if (!ok) {
      throw new Error(`${DATA_URL} is missing "${key}" (expected ${type === "array" ? "an array" : "an object"}).`);
    }
  }
}

async function loadPortfolio() {
  showLoading();
  try {
    // no-cache: always revalidate, so edits to the JSON show up on reload
    const response = await fetch("data/portfolio.json", { cache: "no-cache" });

    if (!response.ok) {
      throw new Error(`The server returned ${response.status}${response.statusText ? " " + response.statusText : ""} for ${DATA_URL}. Check that the file exists at that path.`);
    }

    let data;
    try {
      data = await response.json();
    } catch (parseError) {
      throw new Error(`${DATA_URL} is not valid JSON (${parseError.message}). Look for trailing commas, comments, or single quotes.`);
    }

    validatePortfolio(data);
    state.data = data;
    renderPortfolio(data);
    showContent();
  } catch (error) {
    console.error("Portfolio failed to load:", error);
    showError(error);
  }
}

/* ---------- Loading / error / content states ---------- */
const contentSections = () => $$("main > section:not(.status-panel)");

function showLoading() {
  const panel = $("#status-panel");
  panel.hidden = false;
  panel.dataset.state = "loading";
  $("#status-message").textContent = "Loading portfolio…";
  $("#status-detail").textContent = "";
  $("#retry-btn").hidden = true;
  $("#main").setAttribute("aria-busy", "true");
  contentSections().forEach((section) => { section.hidden = true; });
}

function showError(error) {
  const panel = $("#status-panel");
  panel.dataset.state = "error";
  $("#status-message").textContent = "Portfolio content didn't load.";

  let detail = error && error.message ? error.message : "An unknown error occurred.";
  if (location.protocol === "file:") {
    detail = "Browsers block fetch() for pages opened straight from a folder. Start a local server (for example VS Code Live Server, or run \"python -m http.server\" in the project folder) and open the http://localhost address instead.";
  } else if (error instanceof TypeError) {
    detail = `The request for ${DATA_URL} could not be completed. Check your internet connection, then try again.`;
  }
  $("#status-detail").textContent = detail;

  const retry = $("#retry-btn");
  retry.hidden = false;
  retry.focus();
  $("#main").setAttribute("aria-busy", "false");
  $("#footer-text").textContent = `Content is loaded from ${DATA_URL}.`;
}

function showContent() {
  $("#status-panel").hidden = true;
  contentSections().forEach((section) => { section.hidden = false; });
  $("#main").setAttribute("aria-busy", "false");
  updateOnScroll();
}

/* =========================================================
   Rendering
   ========================================================= */
function renderPortfolio(data) {
  renderIdentity(data.personalInfo);
  renderHero(data.personalInfo, data.socialLinks);
  renderSkills(data.skills);
  renderEducation(data.education);
  renderProjects(data.projects);
  renderContact(data.personalInfo, data.socialLinks);
  renderFooter(data.personalInfo);
}

/* Image with a visible message if the file is missing */
function createMedia({ src, alt, fit, className = "", eager = false }) {
  const figure = el("figure", { className: `media ${className}`.trim() });
  if (!src) {
    figure.classList.add("is-missing");
    figure.dataset.missing = "No image path set in portfolio.json";
    return figure;
  }
  const img = el("img", {
    src,
    alt: alt || "",
    loading: eager ? "eager" : "lazy",
    decoding: "async",
    className: fit === "contain" ? "fit-contain" : null
  });
  img.addEventListener("error", () => {
    figure.classList.add("is-missing");
    figure.dataset.missing = `Image not found: ${src}`;
  }, { once: true });
  figure.append(img);
  return figure;
}

function renderIdentity(info) {
  const name = info.name || "Portfolio";
  document.title = `${name} | Portfolio`;
  $("#brand-name").textContent = info.shortName || name;
  $("#brand-role").textContent = info.title ? info.title.split(",")[0] : "";
  $("#brand-mark").textContent = initialsFrom(info);
}

function renderHero(info, socialLinks) {
  const name = info.name || "Portfolio";
  const summary = [].concat(info.summary || []).map((text) => el("p", { text }));

  // Quick actions: projects, email, then the first non-email social link
  const actions = [el("a", { className: "btn btn-primary", href: "#projects", text: "See my projects" })];
  if (info.email) {
    actions.push(el("a", { className: "btn btn-secondary", href: `mailto:${info.email}` }, [icon("email"), "Email me"]));
  }
  const profileLink = asArray(socialLinks).find((s) => s && s.url && !/^mailto:/i.test(s.url));
  if (profileLink) {
    actions.push(el("a", { className: "btn btn-secondary", href: profileLink.url, ...externalAttrs(profileLink.url) }, [
      icon(profileLink.icon),
      profileLink.platform || "Profile",
      isExternal(profileLink.url) ? hiddenText(" (opens in a new tab)") : null
    ]));
  }

  const facts = asArray(info.facts);
  $("#hero-copy").replaceChildren(
    el("h1", { className: "hero-name", id: "hero-name", text: name }),
    info.title ? el("p", { className: "hero-role", text: info.title }) : null,
    summary.length ? el("div", { className: "hero-summary" }, summary) : null,
    el("p", { className: "hero-actions" }, actions),
    facts.length
      ? el("dl", { className: "hero-facts" }, facts.map((fact) =>
          el("div", {}, [el("dt", { text: fact.label }), el("dd", { text: fact.value })])))
      : null
  );

  $("#hero-visual").replaceChildren(
    el("span", { className: "monogram", "aria-hidden": "true", text: initialsFrom(info) }),
    createMedia({
      src: info.profileImage,
      alt: info.profileImageAlt || `Photo of ${name}`,
      className: "hero-photo",
      eager: true
    })
  );
}

function renderSkills(skills) {
  const list = $("#skills-list");
  if (!skills.length) {
    list.replaceChildren(el("p", { className: "empty-note", text: "No skills listed yet." }));
    return;
  }
  list.replaceChildren(...skills.map((group, index) => {
    const titleId = `skill-group-${index}`;
    return el("article", { className: "skill-row", "aria-labelledby": titleId }, [
      el("h3", { className: "skill-title", id: titleId, text: group.category || "Skills" }),
      el("ul", { className: "chip-list" }, asArray(group.items).map((item) =>
        el("li", { className: "chip", text: item })))
    ]);
  }));
}

function renderEducation(education) {
  const list = $("#education-list");
  if (!education.length) {
    list.replaceChildren(el("li", { className: "empty-note", text: "No education entries yet." }));
    return;
  }
  list.replaceChildren(...education.map((entry, index) => {
    const titleId = `edu-title-${index}`;
    const years = [entry.startYear, entry.endYear].filter(Boolean).join(" – ");
    const meta = [entry.location, entry.status].filter(Boolean).join(", ");
    return el("li", { className: "timeline-item" }, [
      el("article", { "aria-labelledby": titleId }, [
        years ? el("p", { className: "edu-years", text: years }) : null,
        el("h3", { className: "edu-degree", id: titleId, text: entry.degree || entry.institution }),
        entry.degree && entry.institution ? el("p", { className: "edu-school", text: entry.institution }) : null,
        meta ? el("p", { className: "edu-meta", text: meta }) : null,
        asArray(entry.details).length
          ? el("ul", { className: "edu-details" }, entry.details.map((d) => el("li", { text: d })))
          : null
      ])
    ]);
  }));
}

/* ---------- Projects ---------- */
function statusTone(project) {
  if (project.statusTone) return project.statusTone;
  return /progress|development|ongoing|planned/i.test(project.status || "") ? "progress" : "done";
}

function projectMeta(project) {
  if (!project.category && !project.status) return null;
  return el("p", { className: "project-meta" }, [
    project.category ? el("span", { className: "project-category", text: project.category }) : null,
    project.status ? el("span", { className: `status-badge status-${statusTone(project)}`, text: project.status }) : null
  ]);
}

function projectLink(project, className) {
  if (!project.link) return null;
  const external = isExternal(project.link);
  return el("a", { className, href: project.link, ...externalAttrs(project.link) }, [
    project.linkLabel || "View project",
    hiddenText(`: ${project.title}`),
    external ? hiddenText(" (opens in a new tab)") : null,
    external ? icon("external") : null
  ]);
}

const CARD_TECH_LIMIT = 4;

function createProjectCard(project, index) {
  const technologies = asArray(project.technologies);
  const titleId = `project-title-${index}`;
  const searchText = [project.title, project.summary, project.description, project.category, project.status,
    ...technologies, ...asArray(project.highlights)].filter(Boolean).join(" ").toLowerCase();

  const shownTech = technologies.slice(0, CARD_TECH_LIMIT);
  const extraTech = technologies.length - shownTech.length;

  return el("article", {
    className: "project-card",
    "aria-labelledby": titleId,
    dataset: { category: project.category || "", search: searchText }
  }, [
    createMedia({ src: project.image, alt: project.imageAlt || project.title, fit: project.imageFit }),
    el("div", { className: "project-body" }, [
      projectMeta(project),
      el("h3", { className: "project-title", id: titleId, text: project.title || "Untitled project" }),
      (project.summary || project.description)
        ? el("p", { className: "project-summary", text: project.summary || project.description })
        : null,
      technologies.length
        ? el("ul", { className: "chip-list tech-list", "aria-label": "Technologies used" }, [
            ...shownTech.map((tech) => el("li", { className: "chip", text: tech })),
            extraTech > 0 ? el("li", { className: "chip chip-more", text: `+${extraTech} more` }) : null
          ])
        : null,
      el("div", { className: "project-actions" }, [
        el("button", {
          type: "button",
          className: "btn btn-ghost",
          "aria-haspopup": "dialog",
          dataset: { project: index }
        }, ["View details", hiddenText(`: ${project.title}`)]),
        projectLink(project, "text-link")
      ])
    ])
  ]);
}

function renderProjects(projects) {
  const categories = ["All", ...new Set(projects.map((p) => p.category).filter(Boolean))];
  if (!categories.includes(state.filter)) state.filter = "All";

  $("#project-filters").replaceChildren(...categories.map((category) =>
    el("button", {
      type: "button",
      className: "filter-btn",
      "aria-pressed": String(category === state.filter),
      dataset: { filter: category },
      text: category
    })));

  $("#projects-list").replaceChildren(...projects.map(createProjectCard));
  applyProjectFilters();
}

function applyProjectFilters() {
  const cards = $$(".project-card", $("#projects-list"));
  const terms = state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let visible = 0;

  cards.forEach((card) => {
    const matchesCategory = state.filter === "All" || card.dataset.category === state.filter;
    const matchesSearch = terms.every((term) => card.dataset.search.includes(term));
    card.hidden = !(matchesCategory && matchesSearch);
    // The first visible card is featured (full width)
    card.classList.toggle("is-featured", !card.hidden && visible === 0);
    if (!card.hidden) visible += 1;
  });

  const total = cards.length;
  const noun = (n) => (n === 1 ? "project" : "projects");
  $("#results-count").textContent = visible === total
    ? `Showing all ${total} ${noun(total)}`
    : `Showing ${visible} of ${total} ${noun(total)}`;

  const empty = $("#projects-empty");
  empty.hidden = visible > 0;
  if (visible === 0) {
    const inCategory = state.filter !== "All" ? ` in ${state.filter}` : "";
    $("#empty-message").textContent = terms.length
      ? `No projects match "${state.query.trim()}"${inCategory}.`
      : `No projects${inCategory} yet.`;
  }
}

function setFilter(category) {
  state.filter = category;
  $$(".filter-btn").forEach((btn) => btn.setAttribute("aria-pressed", String(btn.dataset.filter === category)));
  applyProjectFilters();
}

/* ---------- Contact / footer ---------- */
function renderContact(info, socialLinks) {
  $("#contact-note").textContent = info.contactNote || "";

  const list = $("#social-list");
  const links = socialLinks.filter((s) => s && s.url);
  if (!links.length) {
    list.replaceChildren(el("li", { className: "empty-note", text: "No contact links yet." }));
    return;
  }
  list.replaceChildren(...links.map((social) => el("li", {}, [
    el("a", { className: "social-link", href: social.url, ...externalAttrs(social.url) }, [
      el("span", { className: "social-icon" }, [icon(social.icon)]),
      el("span", { className: "social-text" }, [
        el("span", { className: "social-platform", text: social.platform || "Link" }),
        el("span", { className: "social-handle", text: social.label || social.url })
      ]),
      isExternal(social.url) ? hiddenText(" (opens in a new tab)") : null
    ])
  ])));
}

function renderFooter(info) {
  const year = new Date().getFullYear();
  $("#footer-text").textContent =
    `© ${year} ${info.name || ""}. Built with HTML, CSS, and vanilla JavaScript; all content is loaded from ${DATA_URL}.`;
}

/* =========================================================
   Feature: project details dialog
   ========================================================= */
function openProjectDialog(index, opener) {
  const project = asArray(state.data && state.data.projects)[index];
  const dialog = $("#project-dialog");
  if (!project || typeof dialog.showModal !== "function") return;

  const technologies = asArray(project.technologies);
  const highlights = asArray(project.highlights);

  $("#dialog-body").replaceChildren(
    el("button", {
      type: "button",
      className: "icon-btn dialog-close",
      "aria-label": "Close project details",
      dataset: { close: "" }
    }, [icon("close")]),
    createMedia({ src: project.image, alt: project.imageAlt || project.title, fit: project.imageFit, eager: true }),
    el("div", { className: "dialog-content" }, [
      projectMeta(project),
      el("h2", { className: "dialog-title", id: "dialog-title", text: project.title || "Untitled project" }),
      project.description ? el("p", { className: "dialog-desc", text: project.description }) : null,
      highlights.length ? el("h3", { className: "dialog-subtitle", text: "What it covers" }) : null,
      highlights.length ? el("ul", { className: "dialog-highlights" }, highlights.map((h) => el("li", { text: h }))) : null,
      technologies.length ? el("h3", { className: "dialog-subtitle", text: "Technologies" }) : null,
      technologies.length
        ? el("ul", { className: "chip-list tech-list" }, technologies.map((t) => el("li", { className: "chip", text: t })))
        : null,
      projectLink(project, "btn btn-primary")
    ])
  );

  state.lastOpener = opener || null;
  dialog.showModal();
  dialog.scrollTop = 0;
  $(".dialog-close", dialog).focus();
}

function initProjectDialog() {
  const dialog = $("#project-dialog");

  $("#projects-list").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-project]");
    if (button) openProjectDialog(Number(button.dataset.project), button);
  });

  dialog.addEventListener("click", (event) => {
    // Close button, or a click on the backdrop (outside the content)
    if (event.target.closest("[data-close]") || event.target === dialog) dialog.close();
  });

  dialog.addEventListener("close", () => {
    if (state.lastOpener) state.lastOpener.focus();
    state.lastOpener = null;
  });
}

/* =========================================================
   Feature: dark / light theme (dark by default)
   ========================================================= */
function readStoredTheme() {
  try { return localStorage.getItem(THEME_KEY); } catch { return null; }
}

function storeTheme(theme) {
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* storage unavailable: theme still applies for this visit */ }
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const isDark = theme === "dark";
  const button = $("#theme-toggle");
  button.setAttribute("aria-pressed", String(isDark));
  button.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
  $("#theme-label").textContent = isDark ? "Light theme" : "Dark theme";
  const metaTheme = $('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute("content", isDark ? "#08070c" : "#f8f6fd");
}

function initTheme() {
  const stored = readStoredTheme();
  applyTheme(stored === "light" ? "light" : "dark");

  $("#theme-toggle").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    storeTheme(next);
  });
}

/* =========================================================
   Feature: mobile navigation drawer
   ========================================================= */
const drawerQuery = window.matchMedia("(max-width: 47.99em)");

function isMenuOpen() {
  return $("#menu-toggle").getAttribute("aria-expanded") === "true";
}

function setMenu(open, { returnFocus = false } = {}) {
  const toggle = $("#menu-toggle");
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  $("#site-nav").classList.toggle("is-open", open);
  $("#nav-overlay").hidden = !open;
  document.body.style.overflow = open ? "hidden" : "";
  if (open) {
    const first = $(".nav-link", $("#site-nav"));
    if (first) window.setTimeout(() => first.focus(), 50);
  } else if (returnFocus) {
    toggle.focus();
  }
}

function initMenu() {
  const toggle = $("#menu-toggle");

  toggle.addEventListener("click", () => setMenu(!isMenuOpen(), { returnFocus: true }));
  $("#nav-overlay").addEventListener("click", () => setMenu(false, { returnFocus: true }));

  $("#site-nav").addEventListener("click", (event) => {
    if (event.target.closest("a") && isMenuOpen()) setMenu(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isMenuOpen()) setMenu(false, { returnFocus: true });
  });

  drawerQuery.addEventListener("change", (event) => {
    if (!event.matches && isMenuOpen()) setMenu(false);
  });
}

/* =========================================================
   Feature: project filter + search
   ========================================================= */
function initProjectControls() {
  $("#project-filters").addEventListener("click", (event) => {
    const button = event.target.closest(".filter-btn");
    if (button) setFilter(button.dataset.filter);
  });

  const search = $("#project-search");
  search.addEventListener("input", () => {
    state.query = search.value;
    applyProjectFilters();
  });
  search.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && search.value) {
      event.stopPropagation();
      search.value = "";
      state.query = "";
      applyProjectFilters();
    }
  });

  // Enter in the search box should not reload the page
  $("#project-tools").addEventListener("submit", (event) => event.preventDefault());

  $("#clear-filters").addEventListener("click", () => {
    search.value = "";
    state.query = "";
    setFilter("All");
    search.focus();
  });
}

/* =========================================================
   Feature: scroll-spy navigation + back-to-top
   ========================================================= */
function setActiveLink(id) {
  $$(".nav-link").forEach((link) => {
    const active = link.getAttribute("href") === `#${id}`;
    link.classList.toggle("is-active", active);
    if (active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

function updateScrollSpy() {
  if (!state.data) return;
  const targets = $$(".nav-link")
    .map((link) => document.getElementById(link.getAttribute("href").slice(1)))
    .filter((section) => section && !section.hidden);
  if (!targets.length) return;

  // Active = the last section whose top has passed 35% of the viewport
  const line = window.innerHeight * 0.35;
  let current = targets[0];
  targets.forEach((section) => {
    if (section.getBoundingClientRect().top <= line) current = section;
  });

  // At the very bottom, the last section wins even if it is short
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
  if (atBottom) current = targets[targets.length - 1];

  setActiveLink(current.id);
}

let scrollTicking = false;

function updateOnScroll() {
  scrollTicking = false;
  $("#back-to-top").classList.toggle("is-visible", window.scrollY > 600);
  updateScrollSpy();
}

function requestScrollUpdate() {
  if (!scrollTicking) {
    scrollTicking = true;
    window.requestAnimationFrame(updateOnScroll);
  }
}

function initScrollFeatures() {
  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate);

  $("#back-to-top").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    $("#top").focus({ preventScroll: true });
  });
}

/* =========================================================
   Start
   ========================================================= */
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initMenu();
  initProjectControls();
  initProjectDialog();
  initScrollFeatures();
  $("#retry-btn").addEventListener("click", loadPortfolio);
  loadPortfolio();
});
