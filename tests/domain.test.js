const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadDomain() {
  const { loadModules } = require("./helpers/load");
  const { ctx } = loadModules(["gheymat-domain.js"]);
  return ctx.Gheymat.Domain;
}

test("domain module loads", () => {
  const D = loadDomain();
  assert.ok(D.Product);
  assert.ok(D.Price);
  assert.ok(D.PriceHistory);
});

test("Product validation", () => {
  const D = loadDomain();
  const p = new D.Product({ name: "Phone" });
  assert.equal(p.validate().ok, true);
  const bad = new D.Product({});
  assert.equal(bad.validate().ok, false);
});

test("Price validation and history stats", () => {
  const D = loadDomain();
  const h = new D.PriceHistory({ productId: "x" });
  h.add(new D.Price({ productId: "x", sellerId: "s1", amount: 100 }));
  h.add(new D.Price({ productId: "x", sellerId: "s1", amount: 150 }));
  assert.equal(h.min(), 100);
  assert.equal(h.max(), 150);
  assert.equal(h.avg(), 125);
});

test("PriceHistory min/max/avg use amountIRR for mixed currencies", () => {
  const D = loadDomain();
  const h = new D.PriceHistory({ productId: "x" });
  h.add(new D.Price({ productId: "x", sellerId: "s1", amount: 100, currency: "IRR" }));
  h.add(new D.Price({ productId: "x", sellerId: "s1", amount: 50, currency: "IRT" })); // 500 IRR
  h.add(new D.Price({ productId: "x", sellerId: "s1", amount: 300, currency: "IRR" }));
  assert.equal(h.min(), 100);
  assert.equal(h.max(), 500);
  assert.equal(h.avg(), 300);
  const back = D.PriceHistory.fromJSON(h.toJSON());
  assert.equal(back.min(), 100);
  assert.equal(back.max(), 500);
  assert.equal(back.avg(), 300);
});

test("in-memory product repository", () => {
  const D = loadDomain();
  const repo = D.createInMemoryProductRepository();
  const p = repo.save(new D.Product({ name: "Laptop" }));
  assert.ok(p.id);
  assert.equal(repo.findAll().length, 1);
  const found = repo.findById(p.id);
  assert.equal(found.name, "Laptop");
  repo.delete(p.id);
  assert.equal(repo.findAll().length, 0);
});

test("serialization round-trip", () => {
  const D = loadDomain();
  const p = new D.Product({ name: "Tablet", brand: "X" });
  const p2 = D.Product.fromJSON(p.toJSON());
  assert.equal(p2.name, "Tablet");
  assert.equal(p2.brand, "X");
});

test("ValidationError on invalid price in history", () => {
  const D = loadDomain();
  const h = new D.PriceHistory({ productId: "x" });
  assert.throws(() => h.add(new D.Price({ productId: "x", sellerId: "s", amount: -5 })), /Validation failed/);
});