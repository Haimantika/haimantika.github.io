import test from "node:test";
import assert from "node:assert/strict";
import { merge, xPosts, linkedin } from "./sync.mjs";
test("public authored updates only, with cross-post deduplication", async (t) => {
  const date = "2026-01-01",
    text = "I spoke at Demo Day";
  const replies = [
    { data: { protected: false, id: "1" } },
    { data: [{ author_id: "1", id: "2", text, created_at: date }] },
    {
      elements: ["PUBLIC", "CONNECTIONS"].map((visibility, i) => ({
        visibility,
        lifecycleState: "PUBLISHED",
        author: "urn:li:person:abc",
        id: "urn:li:share:" + i,
        commentary: i ? "I built a private app" : text,
        createdAt: Date.parse(date),
      })),
    },
  ];
  t.mock.method(globalThis, "fetch", async () =>
    Response.json(replies.shift()),
  );
  const x = await xPosts({}),
    li = await linkedin({
      LINKEDIN_VERSION: "202601",
      LINKEDIN_PERSON_URN: "urn:li:person:abc",
    });
  const items = merge([], x.concat(li));
  assert.equal(items.length, 1);
  assert.equal(items[0].category, "talks");
  assert.deepEqual(merge(items, x), items);
  for (const [text, category] of [
    ["I built an app", "projects"],
    ["I wrote about AI", "articles"],
    ["I joined a team", "work"],
    ["I built an app #noportfolio", undefined],
    ["At lunch", undefined],
  ])
    assert.equal(merge([], [{ ...x[0], text }])[0]?.category, category);
});
test("API failure is reported", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("", { status: 403 }),
  );
  await assert.rejects(xPosts({}), /403/);
});
