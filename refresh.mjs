import { chromium } from "playwright-core";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const file = "content/public.json";
const data = existsSync(file) ? JSON.parse(readFileSync(file)) : {};
async function refresh(key, fn) {
  try {
    const items = await fn();
    if (!items.length) throw Error("Empty list");
    data[key] = items;
    console.log(key, items.length);
  } catch (e) {
    console.warn("::warning::Keeping previous " + key + " — " + e.message);
    if (!data[key]) process.exitCode = 1;
  }
}
await refresh("github", async () => {
  const r = await fetch(
    "https://api.github.com/users/Haimantika/repos?sort=pushed&per_page=100",
    { signal: AbortSignal.timeout(20000) },
  );
  if (!r.ok) throw Error(String(r.status));
  return (await r.json())
    .filter(
      (a) =>
        !a.fork &&
        !a.archived &&
        !a.private &&
        a.name !== "haimantika.github.io" &&
        a.name.toLowerCase() !== "haimantika" &&
        a.owner.login.toLowerCase() === "haimantika",
    )
    .map((a) => ({
      title: a.name,
      url: a.html_url,
      language: a.language,
      stars: a.stargazers_count,
      date: a.pushed_at.slice(0, 10),
    }));
});
const b = await chromium.launch({ channel: "chrome" });
try {
  await refresh("newsletter", async () => {
    const page = await b.newPage();
    const response = await page.request.get(
      "https://newsletter.haimantika.com/feed",
      { timeout: 15000 },
    );
    if (!response.ok()) throw Error(String(response.status()));
    return page.evaluate(
      (xml) => {
        const doc = new DOMParser().parseFromString(xml, "application/xml");
        return Array.from(doc.querySelectorAll("channel > item"), (item) => ({
          title: item.querySelector("title")?.textContent.trim(),
          url: item.querySelector("link")?.textContent.trim(),
          publisher: "Newsletter",
        }))
          .filter(
            (a) =>
              a.title &&
              a.url?.startsWith("https://newsletter.haimantika.com/p/"),
          )
          .slice(0, 4);
      },
      await response.text(),
    );
  });
  await refresh("entire", async () => {
    const p = await b.newPage();
    await p.goto("https://entire.com/blog/authors/haimantika_mitra", {
      waitUntil: "domcontentloaded",
    });
    return p.locator('a[href^="/blog/"]').evaluateAll((links) =>
      links
        .filter(
          (a) =>
            a.querySelector("h2") &&
            a.textContent.includes("Haimantika Mitra") &&
            a.origin === "https://entire.com",
        )
        .map((a) => ({
          title: a.querySelector("h2").textContent.trim(),
          url: a.href,
          publisher: "Entire",
        })),
    );
  });
  await refresh("digitalocean", async () => {
    const p = await b.newPage();
    await p.goto("https://www.digitalocean.com/community/users/Haimantika", {
      waitUntil: "domcontentloaded",
    });
    const selector = 'a[href*="/community/tutorials/"]';
    await p.waitForSelector(selector);
    const results = new Map();
    for (let i = 0; i < 15; i++) {
      const links = await p.locator(selector).evaluateAll((list) =>
        list
          .filter(
            (a) =>
              a.origin === "https://www.digitalocean.com" &&
              a.innerText.trim().length > 10,
          )
          .map((a) => ({
            title: a.innerText.trim(),
            url: a.href,
            publisher: "DigitalOcean",
          })),
      );
      for (const a of links) results.set(a.url, a);
      const next = p.getByRole("button", { name: "Next page" });
      if (!(await next.count()) || (await next.isDisabled()) || !links.length)
        break;
      await next.click({ timeout: 5000 });
      await p.waitForFunction(
        (url) => ![...document.links].some((a) => a.href === url),
        links[0].url,
        { timeout: 8000 },
      );
      await p.waitForSelector(selector);
    }
    return [...results.values()];
  });
} finally {
  await b.close();
}
writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
