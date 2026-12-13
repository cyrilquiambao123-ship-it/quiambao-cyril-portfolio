# Cyril Young S. Quiambao: JSON-Driven Personal Portfolio

**IT 110 Final Project:** JSON-Driven Personal Portfolio Website
**Author:** Cyril Young S. Quiambao, 3rd-year BSIT student, Caraga State University (Butuan City)
**Repository:** https://github.com/cyrilquiambao123-ship-it/quiambao-cyril-portfolio
**Live site (GitHub Pages):** https://cyrilquiambao123-ship-it.github.io/quiambao-cyril-portfolio/

## Description

A responsive personal portfolio website whose content lives entirely in one JSON file, `data/portfolio.json`. `index.html` holds only the semantic page structure and empty containers. On page load, `js/script.js` fetches the JSON and builds the About, Skills, Projects, Education, and Contact sections from it. Adding a project, skill, education entry, or social link is a JSON edit only; no HTML or JavaScript changes are needed.

The design uses a dark violet theme by default (near-black `#08070c` / `#110d1b` with violet `#8b5cf6`, `#a855f7`, `#c4b5fd`) and a light theme (white and `#f8f6fd` with `#0d0a14` text and `#6d28d9` / `#7c3aed` accents). The layout avoids the usual centered banner and top bar:

- **Sidebar navigation** on desktop that becomes a top bar on tablets and a slide-in drawer on phones.
- **Split hero:** name, role, summary, quick actions, and key facts on the left; the portrait over a large outlined monogram on the right.
- **Asymmetric skills and education band:** skills as an editorial list of rows (category on the left, items on the right) next to a narrower education timeline card.
- **Project showcase:** filter chips and search; the first visible project is featured full width; each project opens a details dialog with the full description, scope, and technologies.

## Technologies

- **HTML5:** semantic elements (`header`, `nav`, `main`, `section`, `article`, `figure`, `footer`, `dialog`)
- **CSS3:** custom properties, Flexbox, CSS Grid, media queries, `prefers-reduced-motion`
- **Vanilla JavaScript (ES6+):** `fetch()`, `async`/`await`, `try`/`catch`, DOM rendering, native `<dialog>`, `localStorage`
- **JSON:** the single source of portfolio content

No frameworks, no external CSS or JS libraries, and no external fonts.

## Features

1. **JSON-driven rendering:** all portfolio content comes from `data/portfolio.json`.
2. **Loading and error states:** a visible loading indicator while the JSON loads; a clear error message (HTTP error, invalid JSON, missing section, or page opened from `file://`) with a **Try again** button.
3. **Mobile navigation drawer:** slides in from the right; closes on link click, the overlay, or Escape; focus moves into the drawer and back to the menu button.
4. **Dark / light theme toggle:** dark by default; your choice is remembered in `localStorage`.
5. **Project category filter:** filter chips are generated from the `category` values in the JSON.
6. **Live project search:** matches title, summary, description, category, status, technologies, and highlights, with a result count and an empty state.
7. **Project details dialog:** a native `<dialog>` with the full description, scope list, all technologies, and the project link; closes with the close button, Escape, or a click outside; focus returns to the button that opened it.
8. **Scroll-spy navigation:** highlights the section currently in view.
9. **Back-to-top button:** appears after scrolling down.
10. **Accessibility:** skip link, visible keyboard focus rings, descriptive `alt` text from the JSON, WCAG AA color contrast in both themes, reduced-motion support.
11. **Missing image notice:** if an image path in the JSON is wrong, the card shows `Image not found: <path>` instead of a broken image.

## Folder structure

```
Quiambao_Cyril_Section/
├── index.html
├── README.md
├── css/
│   └── style.css
├── js/
│   └── script.js
├── data/
│   └── portfolio.json
└── images/
    ├── profile.jpg
    ├── project1.jpg
    ├── project2.jpg
    └── project3.jpg
```

All paths are relative (`data/portfolio.json`, `images/...`), so the site works on a GitHub Pages project subpath.

## JSON structure

| Key | Type | Contents |
| --- | --- | --- |
| `personalInfo` | object | `name`, `shortName`, `initials` (for the monogram), `title`, `summary` (array of paragraphs), `facts` (array of `{label, value}`), `email`, `profileImage`, `profileImageAlt`, `contactNote` |
| `socialLinks` | array | `{ platform, label, url, icon }`; `icon` is one of `code`, `repo`, `email`, `web`, `person`, `phone`, `link` |
| `skills` | array | `{ category, items: [] }` |
| `education` | array | `{ institution, degree, location, startYear, endYear, status, details: [] }` |
| `projects` | array | `{ title, category, status, statusTone, summary, description, highlights: [], image, imageAlt, imageFit, technologies: [], link, linkLabel }` |

`statusTone` is `"done"` or `"progress"`. `summary` is the short text on the card; `description` and `highlights` appear in the details dialog. `imageFit` is optional; use `"contain"` for diagrams that shouldn't be cropped.

### Adding a project (no HTML or JS changes)

Add a comma after the last project object, then paste a new one:

```json
{
  "title": "New Project",
  "category": "Web app",
  "status": "Completed",
  "statusTone": "done",
  "summary": "One sentence for the card.",
  "description": "What it does, in two or three sentences, shown in the details dialog.",
  "highlights": ["Main feature", "Another feature"],
  "image": "images/project4.jpg",
  "imageAlt": "Describe what the screenshot shows",
  "technologies": ["HTML5", "CSS3", "JavaScript"],
  "link": "https://github.com/cyrilquiambao123-ship-it/new-project",
  "linkLabel": "View repository"
}
```

A new `category` automatically gets its own filter button. Skills, education entries, and social links work the same way.

## Running locally

Browsers block `fetch()` on pages opened directly from a folder (`file://`), so use a local server:

- **VS Code:** install the Live Server extension, right-click `index.html`, and choose **Open with Live Server**.
- **Python:** run `python -m http.server 8000` in this folder, then open http://localhost:8000.

## Deploying to GitHub Pages

1. Create a public repository named `quiambao-cyril-portfolio`.
2. Upload the **contents** of this folder so `index.html` sits at the root of the repository.
3. Go to **Settings → Pages**, set **Source** to *Deploy from a branch*, choose `main` and `/ (root)`, then click **Save**.
4. After a minute or two, the site is live at https://cyrilquiambao123-ship-it.github.io/quiambao-cyril-portfolio/.

**Notes:**
- GitHub Pages file names are case-sensitive: `images/Project1.JPG` and `images/project1.jpg` are different files. Match the JSON exactly.
- After editing `portfolio.json`, GitHub Pages can take a few minutes to rebuild and its cache can hold the old file for up to 10 minutes. Hard-refresh with Ctrl+Shift+R.
- Validate the JSON before pushing (for example, paste it into https://jsonlint.com).
