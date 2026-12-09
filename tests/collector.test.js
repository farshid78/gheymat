const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function load() {
  const { loadModules } = require("./helpers/load");
  const { ctx } = loadModules(["gheymat-domain.js", "gheymat-storage.js", "gheymat-collector.js"]);
  return ctx;
}


test("normalizeCurrency", () => {
  const ctx = load();
  const C = ctx.Gheymat.Collector;
  const r = C.normalizeCurrency(10, "IRT");
  assert.equal(r.currency, "IRT");
  assert.equal(r.amountIRR, 100);
});

test("qualityCheck", () => {
  const ctx = load();
  const C = ctx.Gheymat.Collector;
  const ok = C.qualityCheck({ name: "P", amount: 100, currency: "IRR", sellerName: "S" });
  assert.equal(ok.ok, true);
  const bad = C.qualityCheck({ amount: -1, currency: "IRR" });
  assert.equal(bad.ok, false);
});

test("MockAdapter collect", async () => {
  const ctx = load();
  const C = ctx.Gheymat.Collector;
  const adapter = new C.MockAdapter({ id: "m1", name: "mock" }, [
    { name: "Phone", amount: 100, currency: "IRR", sellerName: "S1" },
    { name: "Bad", amount: -5, currency: "IRR", sellerName: "S2" }
  ]);
  const res = await adapter.collect("");
  assert.equal(res.items.length, 1);
  assert.equal(res.rejected.length, 1);
});

test("MockAdapter filters its fixed data by query", async () => {
  const ctx = load();
  const C = ctx.Gheymat.Collector;
  const adapter = new C.MockAdapter({ id: "m2" }, [
    { name: "Laptop Pro", amount: 100, currency: "IRR", sellerName: "S1" },
    { name: "Phone X", amount: 200, currency: "IRR", sellerName: "S2" }
  ]);
  const res = await adapter.collect("laptop");
  assert.equal(res.items.length, 1);
  assert.equal(res.items[0].name, "Laptop Pro");
  const all = await adapter.collect("");
  assert.equal(all.items.length, 2);
});

test("CollectionPipeline aggregates", async () => {
  const ctx = load();
  const C = ctx.Gheymat.Collector;
  const a1 = new C.MockAdapter({ id: "a1" }, [{ name: "P1", amount: 50, currency: "IRR", sellerName: "S" }]);
  const a2 = new C.MockAdapter({ id: "a2" }, [{ name: "P2", amount: 70, currency: "IRR", sellerName: "S" }]);
  const pipeline = new C.CollectionPipeline([a1, a2]);
  const out = await pipeline.run("");
  assert.equal(out.total, 2);
  assert.equal(out.results.length, 2);
});

test("disabled adapter skipped", async () => {
  const ctx = load();
  const C = ctx.Gheymat.Collector;
  const a = new C.MockAdapter({ id: "a", enabled: false }, [{ name: "P", amount: 10, currency: "IRR", sellerName: "S" }]);
  const pipeline = new C.CollectionPipeline([a]);
  const out = await pipeline.run("q");
  assert.equal(out.total, 0);
  assert.equal(out.results[0].skipped, true);
});

test("retry succeeds after failure", async () => {
  const ctx = load();
  const C = ctx.Gheymat.Collector;
  let calls = 0;
  const fn = function () { calls++; if (calls < 2) return Promise.reject(new Error("fail")); return Promise.resolve("ok"); };
  const r = await C.retry(fn, 3, 1);
  assert.equal(r, "ok");
  assert.equal(calls, 2);
});

test("groupMatches", () => {
  const ctx = load();
  const C = ctx.Gheymat.Collector;
  const groups = C.groupMatches([
    { name: "Phone X", brand: "A", amount: 100 },
    { name: "Phone X", brand: "A", amount: 120 },
    { name: "Tablet Y", brand: "B", amount: 200 }
  ]);
  assert.equal(groups.length, 2);
});