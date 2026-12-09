const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const { loadModules } = require("./helpers/load");
function load() {
  const { ctx } = loadModules(["gheymat-domain.js", "gheymat-collector.js", "gheymat-sources.js"]);
  return ctx;
}

test("listSources returns known sources", () => {
  const ctx = load();
  const S = ctx.Gheymat.Sources;
  const list = S.listSources();
  assert.ok(list.length >= 4);
  const digikala = list.find(function (s) { return s.id === "digikala"; });
  assert.equal(digikala.status, "unsupported");
});

test("buildAdapters includes unsupported adapters", () => {
  const ctx = load();
  const S = ctx.Gheymat.Sources;
  const adapters = S.buildAdapters();
  assert.equal(adapters.length, 4);
});

test("unsupported adapter returns skipped", async () => {
  const ctx = load();
  const S = ctx.Gheymat.Sources;
  const adapters = S.buildAdapters();
  const unsupported = adapters.find(function (a) { return a.id === "digikala"; });
  const res = await unsupported.collect("q");
  assert.equal(res.unsupported, true);
  assert.equal(res.items.length, 0);
});

test("mock source collects items", async () => {
  const ctx = load();
  const S = ctx.Gheymat.Sources;
  const adapters = S.buildAdapters();
  const mock = adapters.find(function (a) { return a.id === "mock-demo"; });
  const res = await mock.collect("نمونه");
  assert.equal(res.items.length, 2);
});

test("pipeline with sources yields items", async () => {
  const ctx = load();
  const S = ctx.Gheymat.Sources;
  const C = ctx.Gheymat.Collector;
  const adapters = S.buildAdapters();
  const pipeline = new C.CollectionPipeline(adapters);
  const out = await pipeline.run("نمونه");
  assert.equal(out.total, 2);
});