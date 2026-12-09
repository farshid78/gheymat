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
  vm.runInContext(extract(html, "gheymat-alerts"), ctx);
  return ctx;
}

test("createAlert", () => {
  const ctx = load();
  const A = ctx.Gheymat.Alerts;
  const a = A.createAlert({ productId: "p1", type: "target", targetPrice: 100 });
  assert.equal(a.productId, "p1");
  assert.equal(a.type, "target");
});

test("evaluate target", () => {
  const ctx = load();
  const A = ctx.Gheymat.Alerts;
  const a = A.createAlert({ productId: "p1", type: "target", targetPrice: 100 });
  assert.equal(A.evaluate({ productId: "p1", amount: 90 }, a), true);
  assert.equal(A.evaluate({ productId: "p1", amount: 150 }, a), false);
});

test("evaluateAll", () => {
  const ctx = load();
  const A = ctx.Gheymat.Alerts;
  const a = A.createAlert({ productId: "p1", type: "below", targetPrice: 100 });
  const triggered = A.evaluateAll([{ productId: "p1", amount: 50 }], [a]);
  assert.equal(triggered.length, 1);
});

test("drop_percent", () => {
  const ctx = load();
  const A = ctx.Gheymat.Alerts;
  const a = A.createAlert({ productId: "p1", type: "drop_percent", dropPercent: 10 });
  const triggered = A.evaluateAll([{ productId: "p1", amount: 80 }], [a], { p1: 100 });
  assert.equal(triggered.length, 1);
});

test("Watchlist", () => {
  const ctx = load();
  const A = ctx.Gheymat.Alerts;
  const w = new A.Watchlist();
  w.add({ productId: "p1", name: "Phone" });
  assert.equal(w.has("p1"), true);
  assert.equal(w.list().length, 1);
  w.remove("p1");
  assert.equal(w.has("p1"), false);
});

test("notify queue", () => {
  const ctx = load();
  const A = ctx.Gheymat.Alerts;
  A.clearQueue();
  A.notify("title", "body");
  assert.equal(A.getQueue().length, 1);
});