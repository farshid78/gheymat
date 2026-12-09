const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function load() {
  const candidates = [
    path.join(__dirname, "..", "app", "src", "main", "assets", "index.html"),
    path.join(__dirname, "..", "index.html"),
    path.join(__dirname, "..", "gheymat", "index.html")
  ];
  const htmlPath = candidates.find(function (p) { return fs.existsSync(p); });
  if (!htmlPath) throw new Error("index.html not found");
  const html = fs.readFileSync(htmlPath, "utf8");
  const ctx = vm.createContext({ console: console, setTimeout: setTimeout, clearTimeout: clearTimeout });
  for (const id of ["gheymat-domain", "gheymat-storage", "gheymat-collector"]) {
    const m = html.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)<\\/script>'));
    if (m) vm.runInContext(m[1], ctx);
  }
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
  const res = await adapter.collect("phone");
  assert.equal(res.items.length, 1);
  assert.equal(res.rejected.length, 1);
});

test("CollectionPipeline aggregates", async () => {
  const ctx = load();
  const C = ctx.Gheymat.Collector;
  const a1 = new C.MockAdapter({ id: "a1" }, [{ name: "P1", amount: 50, currency: "IRR", sellerName: "S" }]);
  const a2 = new C.MockAdapter({ id: "a2" }, [{ name: "P2", amount: 70, currency: "IRR", sellerName: "S" }]);
  const pipeline = new C.CollectionPipeline([a1, a2]);
  const out = await pipeline.run("q");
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