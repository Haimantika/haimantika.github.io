import { readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { parse } from "yaml";
import { marked } from "marked";
const read = (f) => readFileSync("content/" + f, "utf8"),
  p = parse(read("profile.yml")),
  base = "https://haimantika.com",
  name = "Haimantika Mitra",
  person = {
    "@type": "Person",
    "@id": base + "/#person",
    name,
    url: base + "/",
    image: base + "/portrait.webp",
    jobTitle: p.role,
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
    full = home ? name + " | " + p.role : title + " | " + name;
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
<link rel="icon" href="/images/favicon.png"><link rel="stylesheet" href="/portfolio.css"><script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script></head>
<body><a class="skip" href="#main">Skip to content</a><header><a class="logo" href="/" aria-label="Haimantika Mitra home">hm<i>.</i></a><nav>${Object.entries(
      sections,
    )
      .map(
        ([k, v]) =>
          `<a href="/${k}/" ${path.startsWith("/" + k + "/") ? 'aria-current="true"' : ""}>${v}</a>`,
      )
      .join("")}</nav>${link(p.newsletter, "Newsletter", "pill")}</header>
<main id="main">${body}</main><footer><b>${name}</b><a href="/contact/">Contact</a>${socials}</footer></body></html>`,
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
      `<article><a href="/${dir}/">← All ${label.toLowerCase()}</a><h1>${esc(a.title)}</h1>${esc(a.dateMonthYear || a.date || "")}${a.image ? `<img src="${esc(a.image)}" alt="">` : ""}${dir === "articles" ? "" : "<p>" + esc(a.description) + "</p>"}${actions(a)}${a.body}</article>`,
      dir === "articles" ? "Article" : "WebPage",
    );
  page(
    "/" + dir + "/",
    label,
    label +
      " by " +
      name +
      ". " +
      items
        .slice(0, 2)
        .map((a) => a.title)
        .join(" and ") +
      ".",
    `<h1>${label}</h1>${items.map((a) => `<section>${a.image ? `<img loading="lazy" src="${esc(a.image)}" alt="">` : ""}<div><small>${esc(a.dateMonthYear || a.date || "")}</small><h2>${link(a.path, a.title)}</h2><p>${esc(a.description)}</p>${actions(a)}</div></section>`).join("")}`,
    "CollectionPage",
  );
  const feed = `<rss version="2.0"><channel><title>${name} — ${label}</title><link>${base}/${dir}/</link><description>${label}</description>${items.map((a) => `<item><title>${esc(a.title)}</title><link>${base + a.path}</link><guid>${base + a.path}</guid><description>${esc(a.description)}</description></item>`).join("")}</channel></rss>`;
  save("/" + dir + "/index.xml", feed);
  if (dir === "articles") save("/index.xml", feed);
}
page(
  "/work/",
  "Work",
  name + "’s experience at DigitalOcean, Hashnode, Appwrite and Microsoft.",
  "<article><h1>Work</h1>" + load("work", "_index.md").body + "</article>",
);
page(
  "/404.html",
  "Page missing",
  "Page missing",
  "<h1>Page missing</h1>" + link("/", "Back home"),
);
const project = groups.projects.find((a) => a.slug === p.project),
  talk = groups.talks.find((a) => a.slug === p.talk);
const card = (kind, title, url, art) =>
  `<a class="card" href="${url}"><small>${kind}</small><span aria-hidden="true">${url.startsWith("/") ? "→" : "↗"}</span><svg aria-hidden="true" viewBox="0 0 180 120" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${art}</svg><h3>${esc(title)}</h3></a>`;
page(
  "/",
  name,
  name + " is a " + p.role + ". " + p.bio,
  `<div class="hero"><div><small><em></em>${esc(p.role)}</small><h1>Haimantika<br>Mitra<i>.</i></h1><p>${esc(p.bio)}</p><div class="links">${link("/projects/", "View projects", "pill dark")}${link(p.linkedin, "LinkedIn")}${link(p.github, "GitHub")}</div></div>
<div class="photo"><img src="/portrait.webp" alt="Haimantika Mitra" width="960" height="960"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 1V99M1 50H99M15 15L85 85M15 85L85 15" stroke="currentColor" stroke-width="11"/></svg></div></div>
<h2 class="selected">Selected work</h2><div class="cards">
${card("Project", project.title, project.path, '<path stroke-dasharray="4 7" d="M6 85Q65 123 62 83C60 52 12 77 85 90"/><path fill="white" d="M38 48L149 11 108 105 86 71 74 91 72 59Z"/><path d="M72 59L149 11 86 71 74 91Z" fill="currentColor"/>')}
${card("Ebook", "How to DevRel for Startups", p.book, '<g transform="rotate(-14 90 60)"><path fill="currentColor" d="M26 22Q56 13 90 32Q124 13 154 22V101Q120 94 90 111Q60 94 26 101Z"/><path fill="white" d="M32 12Q66 7 90 25Q119 7 148 12V91Q120 85 90 103Q62 85 32 91Z"/><path d="M90 25V103M45 33L74 41M45 46L74 54M45 59L65 65M109 49L135 42M122 32V60M112 39L132 54M112 58L132 34"/></g>')}
${card("Talk", talk.title, talk.path, '<g transform="rotate(30 90 60)"><rect x="68" y="5" width="44" height="70" rx="22" fill="white"/><path d="M56 46V52A34 34 0 0 0 124 52V46M90 86V108M68 109H112M69 26H82M69 36H82M69 46H82M98 26H111M98 36H111M98 46H111"/></g><path d="M143 17L156 6M148 32L167 30M146 46L160 53"/>')}
</div><article><h2>What do I write about?</h2><p>I write about working in developer relations, from sending a first cold email to building developer communities. I also wrote ${link(p.book, "How to DevRel for Startups")}.</p>${link("/articles/", "Read my articles")}</article>`,
  "ProfilePage",
);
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
