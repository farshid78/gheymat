const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function extract(html, id) {
  const tag = '<script id="' + id + '">';
  const i = html.indexOf(tag);
  const j = html.indexOf("</script>", i);
  return html.slice(i + tag.length, j);
}

function load() {
  const candidates = [
    path.join(__dirname, "..", "app", "src", "main", "assets", "index.html"),
    path.join(__dirname, "..", "index.html"),
    path.join(__dirname, "..", "gheymat", "index.html")
  ];
  const htmlPath = candidates.find(function (p) { return fs.existsSync(p); });
  if (!htmlPath) throw new Error("index.html not found");
  const html = fs.readFileSync(htmlPath, "utf8");
  const ctx = vm.createContext({ console: console });
  vm.runInContext(extract(html, "gheymat-analytics"), ctx);
  return ctx;
}

test("stats", () => {
  const ctx = load();
  const A = ctx.Gheymat.Analytics;
  const s = A.stats([{ amount: 10 }, { amount: 20 }, { amount: 30 }]);
  assert.equal(s.count, 3);
  assert.equal(s.min, 10);
  assert.equal(s.max, 30);
  assert.equal(s.avg, 20);
});

test("volatility", () => {
  const ctx = load();
  const A = ctx.Gheymat.Analytics;
  const v = A.volatility([{ amount: 10 }, { amount: 20 }, { amount: 30 }]);
  assert.ok(v > 0);
});

test("trend up", () => {
  const ctx = load();
  const A = ctx.Gheymat.Analytics;
  assert.equal(A.trend([{ amount: 10 }, { amount: 20 }]), "up");
});

test("trend down", () => {
  const ctx = load();
  const A = ctx.Gheymat.Analytics;
  assert.equal(A.trend([{ amount: 20 }, { amount: 10 }]), "down");
});

test("priceDrop", () => {
  const ctx = load();
  const A = ctx.Gheymat.Analytics;
  assert.equal(A.priceDrop([{ amount: 100 }, { amount: 80 }], 10), true);
  assert.equal(A.priceDrop([{ amount: 100 }, { amount: 95 }], 10), false);
});

test("chartData", () => {
  const ctx = load();
  const A = ctx.Gheymat.Analytics;
  const cd = A.chartData([{ amount: 5, observedAt: "2024-01-01" }]);
  assert.equal(cd.length, 1);
  assert.equal(cd[0].v, 5);
});

test("record", () => {
  const ctx = load();
  const A = ctx.Gheymat.Analytics;
  const h = A.record(null, { amount: 7 });
  assert.equal(h.entries.length, 1);
});