import { readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { parse } from "yaml";
import { marked } from "marked";
const read = (f) => readFileSync("content/" + f, "utf8"),
  p = parse(read("profile.yml")),
  position = p.role + " at " + p.employer,
  base = "https://haimantika.com",
  name = "Haimantika Mitra",
  person = {
    "@type": "Person",
    "@id": base + "/#person",
    name,
    url: base + "/",
    image: base + "/portrait.webp",
    jobTitle: p.role,
    worksFor: { "@type": "Organization", name: p.employer, url: p.employerUrl },
    description: p.bio,
    sameAs: [p.github, p.linkedin, p.twitter, p.newsletter],
  };
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const save = (file, data) => {
  mkdirSync("docs" + file.slice(0, file.lastIndexOf("/") + 1), {
    recursive: true,
  });
  writeFileSync("docs" + file, data);
};
const pages = [],
  sections = {
    projects: "Projects",
    articles: "Articles",
    talks: "Talks",
    work: "Work",
  };
const link = (url, label, cls = "") =>
  `<a class="${cls}" href="${esc(url)}">${esc(label)} <span aria-hidden="true">${url.startsWith("/") ? "→" : "↗"}</span></a>`;
const socials =
  link(p.github, "GitHub") +
  link(p.linkedin, "LinkedIn") +
  link(p.twitter, "X");
function page(path, title, desc, body, type = "WebPage") {
  const url = base + path,
    home = path === "/",
    full = home ? name + " | " + position : title + " | " + name;
  if (path != "/404.html") pages.push(url);
  const schema = {
    "@context": "https://schema.org",
    "@type": type,
    url,
    name: title,
    description: desc,
    ...(home ? { mainEntity: person } : { author: person }),
  };
  save(
    path.endsWith("/") ? path + "index.html" : path,
    `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${person.image}"><meta property="og:url" content="${url}"><meta property="og:type" content="${type === "Article" ? "article" : "website"}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="apple-touch-icon" href="/images/apple-touch-icon.png?v=2"><script defer src="/search.js"></script><link rel="stylesheet" href="/portfolio.css"><script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script></head>
<body><a class="skip" href="#main">Skip to content</a><header><a class="logo" href="/" aria-label="Haimantika Mitra home">hm.</a><nav>${Object.entries(
      sections,
    )
      .map(
        ([k, v]) =>
          `<a href="/${k}/" ${path.startsWith("/" + k + "/") ? 'aria-current="true"' : ""}>${v}</a>`,
      )
      .join(
        "",
      )}</nav><button data-open hidden>Search <kbd>⌘ K</kbd></button></header>
<dialog aria-label="Search portfolio"><div class="bar"><input type="search" aria-label="Search" placeholder="Search projects, articles, talks…"><button data-close>Close</button></div><div id="results"></div></dialog><main id="main">${body}</main><footer><b>${name}</b><a href="/now/">Now</a>${home ? link(p.newsletter, "Newsletter") : link("/contact/", "Contact")}</footer></body></html>`,
  );
}
function load(dir, file) {
  const [, meta, body] = read(dir + "/" + file).match(
    /^---\s*\n([\s\S]*?)\n---([\s\S]*)$/,
  );
  const slug = file.slice(0, -3).toLowerCase();
  return {
    ...parse(meta),
    slug,
    path: "/" + dir + "/" + slug + "/",
    body: marked.parse(body),
  };
}
const posts = JSON.parse(read("social.json")).filter((a) => !a.hidden);
const writing = parse(read("writing.yml"));
const writingRows = writing
  .map((a) => row(a.publisher, a.title, a.url))
  .join("");
const catalog = JSON.parse(read("public.json"));
const publications = [
  ...new Map(
    [
      ...writing,
      ...catalog.newsletter,
      ...catalog.entire,
      ...catalog.digitalocean,
    ].map((a) => [a.url, a]),
  ).values(),
];
const pubRows = (items) =>
  items.map((a) => row(a.publisher, a.title, a.url)).join("");
const repos = catalog.github;
const repoRows = (items) =>
  items
    .map((a) => row(a.language || "GitHub", a.title + " · ☆ " + a.stars, a.url))
    .join("");
function stats(a) {
  const r = repos.find((r) => [a.codeUrl, a.tryUrl].includes(r.url));
  return r
    ? `<small class="stats">${esc(r.language || "GitHub")} · ☆ ${r.stars} stars · Updated ${r.date}</small>`
    : "";
}
const speaker = `<p class="bio">I speak about AI applications, open source and building developer communities.</p>
<div class="socials">${link(p.linkedin, "Invite me to speak")}<a href="/portrait.webp" download="Haimantika-Mitra.webp">Download headshot ↓</a></div>
<details><summary>Speaker bio</summary><p>${esc(p.speakerBio)}</p><a href="/speaker-bio.txt" download>Download bio ↓</a></details><div class="heading"><h2>Recordings</h2></div>`;
save("/speaker-bio.txt", p.speakerBio + "\n");
const opening = {
  talks: speaker,
  projects: `<p class="muted">A few things I’ve built. <a href="#github">Recent GitHub activity ↓</a></p>`,
  articles: `<div class="heading"><h2>Newsletter</h2>${link(p.newsletter, "All issues")}</div>${pubRows(catalog.newsletter)}
<div class="heading"><h2>Entire</h2></div>${pubRows(catalog.entire)}
<div class="heading"><h2>DigitalOcean</h2></div>${pubRows(catalog.digitalocean)}
${pubRows(writing.filter((a) => ![...catalog.entire, ...catalog.digitalocean].some((b) => a.url === b.url)))}
<div class="heading"><h2>Personal essays</h2></div>`,
};
const githubBlock = `<div id="github" class="heading"><h2>Recently updated</h2>${link(p.github, "GitHub")}</div>${repoRows(repos.slice(0, 5))}`;
const groups = {};
for (const dir of ["projects", "talks", "articles"]) {
  const items = (groups[dir] = readdirSync("content/" + dir)
    .filter((f) => /^[\w-]+\.md$/.test(f) && !f.startsWith("_"))
    .map((f) => load(dir, f)));
  const rank = (a) => Date.parse(a.date || a.dateMonthYear || "") || 0;
  items.sort(
    (a, b) =>
      rank(b) - rank(a) ||
      Number(b.slug === p.project) - Number(a.slug === p.project) ||
      b.slug.localeCompare(a.slug),
  );
  for (const entry of items) {
    if (!entry.title || !entry.description || !/^[a-z0-9_-]+$/.test(entry.slug))
      throw Error("Check title, description and filename for " + entry.path);
  }
  const label = sections[dir];
  const actions = (a) =>
    [
      [a.link, "Watch talk"],
      [
        a.tryUrl,
        a.tryUrl?.includes("github.com") ? "View on GitHub" : "Open project",
      ],
      [a.codeUrl, "Source code"],
    ]
      .filter(([u]) => u)
      .map(([u, l]) => link(u, l, "pill"))
      .join(" ");
  for (const a of items)
    page(
      a.path,
      a.title,
      a.description,
      `<article><a href="/${dir}/">← All ${label.toLowerCase()}</a><h1>${esc(a.title)}</h1>${esc(a.dateMonthYear || a.date || "")}${a.image ? `<img src="${esc(a.image)}" alt="">` : ""}${dir === "articles" ? "" : "<p>" + esc(a.description) + "</p>"}${stats(a)}${actions(a)}${a.body}</article>`,
      dir === "articles" ? "Article" : "WebPage",
    );
  page(
    "/" + dir + "/",
    label,
    label +
      " by " +
      name +
      ". " +
      (dir === "articles" ? writing : items)
        .slice(0, 2)
        .map((a) => a.title)
        .join(" and ") +
      ".",
    `<h1>${label}</h1>${opening[dir]}${activity(posts.filter((a) => a.category === dir))}${items.map((a) => `<section>${a.image ? `<img loading="lazy" src="${esc(a.image)}" alt="">` : ""}<div><small>${esc(a.dateMonthYear || a.date || "")}</small><h2>${link(a.path, a.title)}</h2><p>${esc(a.description)}</p>${stats(a)}${actions(a)}</div></section>`).join("")}${dir === "projects" ? githubBlock : ""}`,
    "CollectionPage",
  );
  const feed = `<rss version="2.0"><channel><title>${name} — ${label}</title><link>${base}/${dir}/</link><description>${label}</description>${items.map((a) => `<item><title>${esc(a.title)}</title><link>${base + a.path}</link><guid>${base + a.path}</guid><description>${esc(a.description)}</description></item>`).join("")}</channel></rss>`;
  save("/" + dir + "/index.xml", feed);
  if (dir === "articles") save("/index.xml", feed);
}
page(
  "/work/",
  "Work",
  name +
    "’s experience at " +
    p.employer +
    ", DigitalOcean, Hashnode, Appwrite and Microsoft.",
  `<article><h1>Work</h1>${activity(posts.filter((a) => a.category === "work"))}` +
    load("work", "_index.md").body +
    "</article>",
);
page(
  "/404.html",
  "Page missing",
  "Page missing",
  "<h1>Page missing</h1>" + link("/", "Back home"),
);
const project = groups.projects.find((a) => a.slug === p.project),
  talk = groups.talks.find((a) => a.slug === p.talk);
function row(label, title, path) {
  return `<a class="row" href="${esc(path)}"><small>${esc(label)}</small><strong>${esc(title)}</strong><span aria-hidden="true">${path.startsWith("/") ? "→" : "↗"}</span></a>`;
}
function activity(entries) {
  return entries.map((a) => row(a.date.slice(0, 10), a.title, a.url)).join("");
}
page(
  "/activity/",
  "Activity",
  "Professional updates from Haimantika Mitra on X and LinkedIn.",
  `<h1>Activity</h1>${activity(posts) || "<p>No imported posts yet.</p>"}`,
  "CollectionPage",
);
page(
  "/",
  name,
  name + " works in " + position + ". " + p.bio,
  `
<div class="intro"><img src="/portrait.webp" width="82" height="82" alt=""><div><h1>Haimantika Mitra</h1><p>${esc(p.role)} at <a href="${esc(p.employerUrl)}">${esc(p.employer)}</a></p></div></div>
<p class="bio">${esc(p.bio)}</p><details><summary>More about me</summary><p>${esc(p.story)}</p>${link("/work/", "Work history")}</details><div class="socials">${socials}${link("/now/", "Now")}${link("/contact/", "Contact")}</div>
${posts.length ? `<div class="heading"><h2>Latest</h2>${link("/activity/", "All activity")}</div>${activity(posts.slice(0, 3))}` : ""}
<div class="heading"><h2>Selected work</h2>${link("/projects/", "All projects")}</div>
${row("Project", project.title, project.tryUrl || project.path)}
${row("Book", "How to DevRel for Startups", p.book)}
${row("Talk", talk.title, talk.path)}
<div class="heading"><h2>Selected writing</h2>${link("/articles/", "All articles")}</div>
${writingRows}
${pubRows(catalog.newsletter.slice(0, 1))}
<div class="heading"><h2>Latest from Entire</h2></div>${pubRows(catalog.entire.filter((a) => !writing.some((w) => w.url === a.url)).slice(0, 2))}
`,
  "ProfilePage",
);
page(
  "/now/",
  "Now",
  "What Haimantika Mitra is working on.",
  `<h1>Now</h1><p class="bio">I work in ${esc(p.role)} at ${esc(p.employer)}, where I write about the tools people use to build software with coding agents.</p>
<div class="heading"><h2>Latest writing</h2>${link("/articles/", "All articles")}</div>${pubRows(catalog.entire.slice(0, 3))}
${githubBlock}${posts.length ? "<h2>Updates</h2>" + activity(posts.slice(0, 3)) : ""}`,
);
const search = [
  ...Object.entries({ ...sections, now: "Now", contact: "Contact" }).map(
    ([slug, title]) => ({
      title,
      url: "/" + slug + "/",
      kind: "Page",
      terms:
        slug === "work"
          ? "Entire DigitalOcean Microsoft Hashnode Appwrite"
          : slug === "talks"
            ? "invite speaker headshot bio"
            : "",
    }),
  ),
  ...Object.entries(groups).flatMap(([k, items]) =>
    items.map((a) => ({
      title: a.title,
      url: a.path,
      kind: sections[k],
      terms: a.description,
    })),
  ),
  ...publications.map((a) => ({ ...a, kind: a.publisher })),
  ...repos.map((a) => ({
    title: a.title,
    url: a.url,
    kind: "GitHub",
    terms: a.language,
  })),
  ...posts.map((a) => ({ title: a.title, url: a.url, kind: a.category })),
  { title: "How to DevRel for Startups", url: p.book, kind: "Book" },
];
save("/search.json", JSON.stringify(search));
page(
  "/contact/",
  "Contact",
  "How to contact " + name + " for developer relations and speaking inquiries.",
  `<article><h1>Contact</h1><p>For speaking or developer relations inquiries, message me on ${link(p.linkedin, "LinkedIn")}.</p><p>${link(p.resume, "View my résumé")}</p>${link(p.contact, "More ways to connect")}</article>`,
);
save(
  "/robots.txt",
  "User-agent: *\nAllow: /\nSitemap: " + base + "/sitemap.xml\n",
);
save(
  "/sitemap.xml",
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    pages.map((u) => "<url><loc>" + u + "</loc></url>").join("\n") +
    "</urlset>",
);
for (const [old, target] of Object.entries({
  "articles/devblogs": "articles/article3",
  "talks/page/2": "talks",
  "talks/page/3": "talks",
  tags: "articles",
  categories: "articles",
  testimonials: "work",
  "testimonials/test1": "work",
  ...Object.fromEntries(
    [
      "contact",
      "articles",
      "talks",
      "work",
      "categories",
      "tags",
      "testimonials",
    ].map((k) => [
      k + "/page/1",
      k === "testimonials"
        ? "work"
        : ["tags", "categories"].includes(k)
          ? "articles"
          : k,
    ]),
  ),
})) {
  save(
    "/" + old + "/index.html",
    `<!doctype html><html lang="en"><title>Page moved</title><link rel="canonical" href="${base}/${target}/"><meta http-equiv="refresh" content="0;url=/${target}/"><a href="/${target}/">Continue to ${target}</a></html>`,
  );
}
