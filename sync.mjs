import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const rules = {
  talks:
    /#talk\b|\b(?:i(?:’m|'m| am| will|’ll|'ll)? (?:spoke|speaking|presented|presenting|hosted|hosting|gave a talk|speak)|my (?:talk|session|workshop|keynote)|join me (?:at|for)|catch me (?:at|on)|podcast episode|on stage)\b/i,
  articles:
    /#article\b|\b(?:i (?:just )?(?:wrote|published)|my (?:new |latest )?(?:article|blog|post|newsletter|tutorial)|new blog post)\b/i,
  projects:
    /#project\b|\b(?:(?:i|we) (?:just )?(?:built|shipped|launched|released|open.sourced|made)|my (?:new )?(?:project|app)|introducing|launching|#buildinpublic)\b/i,
  work: /#portfolio\b|\b(?:i (?:joined|started a new|am joining|won)|new role|promoted to|my first day|my team|honored to|excited to announce)\b/i,
};
export function merge(old, raw) {
  const items = [...old];
  for (const a of raw) {
    if (
      !a.public ||
      !a.text ||
      !Number.isFinite(new Date(a.date).getTime()) ||
      !/^https:\/\/(?:x\.com\/\w+\/status\/\d+|(?:www\.)?linkedin\.com\/(?:posts|feed\/update)\/[^\s]+)$/.test(
        a.url,
      )
    )
      continue;
    if (/#noportfolio\b/i.test(a.text)) continue;
    const category = Object.keys(rules).find((k) => rules[k].test(a.text));
    if (!category) continue;
    const clean = a.text
      .replace(/https?:\/\/\S+|#portfolio\b/gi, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!clean) continue;
    const title =
      clean.length > 128
        ? clean.slice(0, 125).replace(/\s+\S*$/, "") + "…"
        : clean;
    const date = new Date(a.date).toISOString();
    if (
      items.some(
        (b) =>
          b.url === a.url ||
          (b.title.toLowerCase() === title.toLowerCase() &&
            Math.abs(Date.parse(b.date) - Date.parse(date)) < 604800000),
      )
    )
      continue;
    items.push({ category, title, url: a.url, date });
  }
  return items.sort((a, b) => b.date.localeCompare(a.date));
}
async function get(url, headers = {}) {
  const r = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(20000),
    redirect: "error",
  });
  if (!r.ok) throw Error("HTTP " + r.status);
  return r.json();
}
export async function xPosts(env) {
  const headers = { Authorization: "Bearer " + env.X_BEARER_TOKEN };
  const { data: user } = await get(
    "https://api.x.com/2/users/by/username/HaimantikaM?user.fields=protected",
    headers,
  );
  if (user.protected !== false) throw Error("Account is not public");
  const q = new URLSearchParams({
    max_results: "100",
    exclude: "replies,retweets",
    "tweet.fields": "created_at,note_tweet,author_id",
  });
  const { data = [], errors } = await get(
    "https://api.x.com/2/users/" + user.id + "/tweets?" + q,
    headers,
  );
  if (errors) throw Error("Timeline unavailable");
  return data.map((t) => ({
    public: t.author_id === user.id,
    text: t.note_tweet?.text || t.text,
    date: t.created_at,
    url: "https://x.com/HaimantikaM/status/" + t.id,
  }));
}
export async function linkedin(env) {
  if (env.LINKEDIN_FEED_URL) {
    if (!env.LINKEDIN_FEED_URL.startsWith("https://"))
      throw Error("HTTPS required");
    const feed = await get(env.LINKEDIN_FEED_URL);
    return feed.filter(
      (a) =>
        a.public === true &&
        a.author === "haimantika-mitra" &&
        a.url?.startsWith("https://www.linkedin.com/"),
    );
  }
  const author = env.LINKEDIN_PERSON_URN;
  if (
    !/^urn:li:person:[\w-]+$/.test(author) ||
    !/^\d{6}$/.test(env.LINKEDIN_VERSION)
  )
    throw Error("Check person URN and version");
  const params = new URLSearchParams({
    q: "author",
    author,
    count: "50",
    sortBy: "LAST_MODIFIED",
  });
  const { elements } = await get(
    "https://api.linkedin.com/rest/posts?" + params,
    {
      "LinkedIn-Version": env.LINKEDIN_VERSION,
      "X-Restli-Protocol-Version": "2.0.0",
      Authorization: "Bearer " + env.LINKEDIN_TOKEN,
    },
  );
  return elements.map((a) => ({
    public:
      a.author === author &&
      a.visibility === "PUBLIC" &&
      a.lifecycleState === "PUBLISHED" &&
      !a.reshareContext,
    text: a.commentary,
    date: a.publishedAt || a.createdAt,
    url: "https://www.linkedin.com/feed/update/" + a.id + "/",
  }));
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const env = process.env,
    file = "content/social.json";
  let items = JSON.parse(readFileSync(file, "utf8"));
  for (const [name, enabled, load] of [
    ["X", env.X_BEARER_TOKEN, xPosts],
    ["LinkedIn", env.LINKEDIN_TOKEN || env.LINKEDIN_FEED_URL, linkedin],
  ]) {
    if (!enabled) {
      console.log(name + " disabled");
      continue;
    }
    try {
      items = merge(items, await load(env));
    } catch (e) {
      console.log(
        "::warning::" +
          name +
          " import failed. " +
          (/^HTTP \d+$/.test(e.message)
            ? e.message
            : "Check configuration or response."),
      );
      process.exitCode = 1;
    }
  }
  writeFileSync(file, JSON.stringify(items, null, 2) + "\n");
}
