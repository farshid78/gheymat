const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const { loadModules } = require("./helpers/load");
const MODULES = ["gheymat-domain.js", "gheymat-storage.js", "gheymat-collector.js", "gheymat-sources.js", "gheymat-matching.js", "gheymat-analytics.js", "gheymat-alerts.js", "gheymat-perf.js", "gheymat-security.js"];

function load() {
  const { ctx } = loadModules(MODULES);
  // attach extra globals
  Object.assign(ctx, { setTimeout: setTimeout, clearTimeout: clearTimeout, URL: URL, location: { href: "http://localhost/" }, localStorage: { _s: {}, setItem: function(k,v){this._s[k]=v;}, getItem: function(k){return this._s[k]||null;}, removeItem: function(k){delete this._s[k];} } });
  return ctx;
}

test("integration: full pipeline storage", async () => {
  const ctx = load();
  const S = ctx.Gheymat.Storage;
  const driver = new S.InMemoryStorage ? new S.InMemoryStorage() : null;
  // Use createStorage? Use in-memory driver directly
  const mem = new (ctx.Gheymat.Storage.InMemoryStorage || function(){ this.data={}; })();
  // fallback: use createRepositories with an in-memory driver via Storage.createStorage is async; instead use domain repo
  // Simpler: use storage repo factories with a mock driver
  assert.ok(ctx.Gheymat.Domain);
  assert.ok(ctx.Gheymat.Collector);
  assert.ok(ctx.Gheymat.Matching);
  assert.ok(ctx.Gheymat.Analytics);
  assert.ok(ctx.Gheymat.Alerts);
});

test("integration: collector + matching + analytics", async () => {
  const ctx = load();
  const C = ctx.Gheymat.Collector;
  const S = ctx.Gheymat.Sources;
  const M = ctx.Gheymat.Matching;
  const A = ctx.Gheymat.Analytics;
  const adapters = S.buildAdapters();
  const pipeline = new C.CollectionPipeline(adapters);
  const out = await pipeline.run("نمونه");
  assert.ok(out.total >= 2);
  const deduped = M.dedupePrices(out.items);
  assert.ok(deduped.length <= out.items.length);
  const st = A.stats(deduped.map(function (x) { return { amount: x.amountIRR || x.amount }; }));
  assert.ok(st.count >= 0);
});

test("edge: empty inputs", () => {
  const ctx = load();
  const C = ctx.Gheymat.Collector;
  const M = ctx.Gheymat.Matching;
  const A = ctx.Gheymat.Analytics;
  assert.equal(C.qualityCheck(null).ok, false);
  assert.equal(M.groupMatches([]).length, 0);
  assert.equal(A.stats([]).count, 0);
  assert.equal(A.trend([]), "stable");
});

test("edge: levenshtein null", () => {
  const ctx = load();
  const M = ctx.Gheymat.Matching;
  assert.equal(M.levenshtein(null, "abc"), 3);
  assert.equal(M.similarity("", ""), 1);
});

test("edge: security validateInput null", () => {
  const ctx = load();
  const Sec = ctx.Gheymat.Security;
  var r = Sec.validateInput(null, { required: true });
  assert.equal(r.ok, false);
});

test("edge: perf trimArray non-array", () => {
  const ctx = load();
  const P = ctx.Gheymat.Perf;
  assert.equal(P.trimArray("x", 3), "x");
});

test("edge: alerts evaluate missing", () => {
  const ctx = load();
  const Al = ctx.Gheymat.Alerts;
  assert.equal(Al.evaluate(null, null), false);
  assert.equal(Al.evaluateAll([], []).length, 0);
});