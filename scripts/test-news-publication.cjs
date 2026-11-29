const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const { test } = require("node:test");

const modules = new Map();
function load(path, mocks = {}) {
  const exports = {};
  const source = ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(source, {
    exports, require: name => mocks[name] ?? modules.get(name) ?? require(name),
    process: { env: { OPENAI_API_KEY: "fixture", AC1899_INGEST_SECRET: "fixture" } },
    Date, AbortSignal, Buffer, URL, Response, fetch, console,
  });
  return exports;
}

for (const name of ["article-text", "news-freshness", "news-review-policy", "publisher-article"]) {
  modules.set("./" + name, load("lib/" + name + ".ts"));
}

test("publication waits for the regular scan to queue its new articles", async () => {
  const order = [];
  const { POST } = load("app/api/news-ingestion/route.ts", {
    "node:timers/promises": { setTimeout: () => new Promise(() => {}) },
    "../../../lib/news-scan-scope": { newsScanScopeAt: () => "Italia" },
    "../../../lib/local-news": { getLocalNews: async ({ onReport }) => {
      await Promise.resolve();
      order.push("queued");
      onReport({ rewriteConfigured: true, failed: 0, checkedAt: new Date().toISOString() });
      return [];
    } },
    "../../../lib/news-editorial-delivery": {
      deliverEditorialDrafts: async () => ({ failed: 0, mailConfigured: true }),
    },
    "../../../lib/news-publication": {
      publishVerifiedNews: async () => {
        order.push("published");
        assert.deepEqual(order, ["queued", "published"]);
        return { publishedIds: ["fixture"], failed: 0 };
      },
    },
  });
  const request = new Request("https://example.org/api/news-ingestion", {
    method: "POST", body: "{}", headers: { authorization: "Bearer fixture" },
  });
  const response = await POST(request);
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).report.publishedIds, ["fixture"]);
});

test("29 November prioritizes official updates and resumes normal selection at midnight", () => {
  const { waitsForEditorialSelection } = load("lib/news-publication.ts", {
    "./local-news": {},
    "./editorial-brief": {},
  });
  const during = Date.parse("2026-11-29T12:00:00+01:00");
  const midnight = Date.parse("2026-11-30T00:00:00+01:00");
  const rumour = { source: "Pianeta Milan", title: "Mercato: nuovi scenari" };
  assert.equal(waitsForEditorialSelection(rumour, during), true);
  assert.equal(waitsForEditorialSelection({ source: "AC Milan", title: "Convocati per Cagliari–Milan" }, during), false);
  assert.equal(waitsForEditorialSelection({ source: "AC Milan", title: "Cagliari–Milan 0-1: Time Machine" }, during), true);
  assert.equal(waitsForEditorialSelection(rumour, midnight), false);
});

test("revises a rejected brief, records final outcomes and avoids duplicate writes", async () => {
  const now = Date.parse("2026-11-28T08:45:00+01:00");
  const title = "Liberali racconta la scelta del Como";
  const sourceDate = "2026-11-28T08:27:05+01:00";
  const text = "Il trequartista ha raccontato l’interesse del Milan e spiegato di aver scelto il Como per crescere.";
  const outdated = '<h1>Un’anteprima addietro</h1><meta property="article:published_time" content="2026-11-27T08:27:05+01:00">';
  const html = `<h1>${title}</h1><meta property="article:published_time" content="${sourceDate}"><article><p>${text.repeat(5)}</p></article>`;
  const publisher = { host:"example.org", source:"Testata", country:"IT" };
  const story = (id, title, coverSource) => ({
    id, title, coverSource, source: publisher.source, date: new Date(now - 20000).toISOString(), category: "Interviste",
  });
  const queue = [
    {id: "valid", candidate: {story: story("valid", title, "https://example.org/valid")}},
    {id: "old", candidate: {story: story("old", "Un’anteprima addietro", "https://example.org/old")}},
  ];
  const archive = [];
  const outcomes = new Map();
  const from = table => ({
    select() {return this;}, gte() {return this;}, order() {return this;},
    async limit() {return {data: table === "ac1899_news_queue" ? queue : archive, error: null};},
    upsert(batch) {return {select: async () => {
      archive.push(...batch);
      return {data: batch.map(({id}) => ({id})), error: null};
    }};},
    update(payload) {return {in: async (_, ids) => {
      for (const id of ids) outcomes.set(id, payload.publication_outcome);
      return {error: null};
    }};},
  });
  let reviewCount = 0;
  class OpenAI {
    static APIError = Error;
    static APIConnectionError = Error;
    chat = {completions: {create: async ({messages}) => {
      assert.ok(JSON.parse(messages[1].content).sourcePassages.p1.includes(text));
      reviewCount++;
      const review = reviewCount === 2 ? {decision:"rewrite", evidenceId:""} :
        {decision:"approved", evidenceId:"p1"};
      return {choices: [{message: {content: reviewCount === 1 ? "{" : JSON.stringify(review)}}]};
    }}};

  }
  const job = load("lib/news-publication.ts", {
    "@supabase/supabase-js": {createClient: () => ({from})},
    openai: {default: OpenAI},
    "./local-news": {approvedSourceSearches: () => [publisher]},
    "./editorial-brief": {
      relevantBriefs: () => [],
      prepareBrief: async (_title, _text, _related, _complete, options) => ({
        title, body: [options.revision ? "Liberali ha spiegato perché ha scelto il Como." : "Bozza iniziale da correggere."],
      }),
    },
    "./publisher-article": {
      ...modules.get("./publisher-article"),
      readPublisherPage: async url => url.endsWith("/valid") ? html : outdated,
    },
  });
  const result = await job.publishVerifiedNews(now);
  assert.equal(result.publishedIds.join(), "valid");
  assert.equal(reviewCount, 3);
  assert.equal(archive[0].story.body[0], "Liberali ha spiegato perché ha scelto il Como.");
  assert.equal(outcomes.get("valid"), "published");
  assert.equal(outcomes.get("old"), "source_metadata_unverified");
  assert.equal((await job.publishVerifiedNews(now)).publishedIds.length, 0);
});
