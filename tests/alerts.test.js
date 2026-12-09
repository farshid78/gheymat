const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const { loadModules } = require("./helpers/load");
function load() {
  const { ctx } = loadModules(["gheymat-alerts.js"]);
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

test("alert type survives storage and still evaluates", async () => {
  const { ctx } = loadModules(["gheymat-domain.js", "gheymat-storage.js", "gheymat-alerts.js"]);
  const S = ctx.Gheymat.Storage;
  const A = ctx.Gheymat.Alerts;
  const repo = S.createAlertRepository(new S.InMemoryStorage());
  await repo.save(A.createAlert({ productId: "p1", type: "target", targetPrice: 100 }));
  const loaded = await repo.findAll();
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].type, "target");
  const triggered = A.evaluateAll([{ productId: "p1", amountIRR: 90 }], loaded, {});
  assert.equal(triggered.length, 1);
  assert.equal(loaded[0].triggered, true);
});

test("notify queue", () => {
  const ctx = load();
  const A = ctx.Gheymat.Alerts;
  A.clearQueue();
  A.notify("title", "body");
  assert.equal(A.getQueue().length, 1);
});