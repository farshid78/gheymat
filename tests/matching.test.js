const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const { loadModules } = require("./helpers/load");
function load() {
  const { ctx } = loadModules(["gheymat-matching.js"]);
  return ctx;
}

test("levenshtein", () => {
  const ctx = load();
  const M = ctx.Gheymat.Matching;
  assert.equal(M.levenshtein("kitten", "sitting"), 3);
  assert.equal(M.levenshtein("", "abc"), 3);
});

test("similarity high for identical", () => {
  const ctx = load();
  const M = ctx.Gheymat.Matching;
  assert.equal(M.similarity("abc", "abc"), 1);
});

test("normalizeSeller", () => {
  const ctx = load();
  const M = ctx.Gheymat.Matching;
  assert.equal(M.normalizeSeller("  Foo Shop  "), "foo");
});

test("extractBrandModel", () => {
  const ctx = load();
  const M = ctx.Gheymat.Matching;
  const r = M.extractBrandModel("Samsung Galaxy S21");
  assert.equal(r.brand, "Samsung");
  assert.equal(r.model, "Galaxy S21");
});

test("groupMatches groups similar", () => {
  const ctx = load();
  const M = ctx.Gheymat.Matching;
  const items = [
    { name: "Samsung Galaxy S21", brand: "Samsung" },
    { name: "Samsung Galaxy S21 128GB", brand: "Samsung" },
    { name: "Apple iPhone 13", brand: "Apple" }
  ];
  const groups = M.groupMatches(items, 0.6);
  assert.ok(groups.length <= 2);
  assert.ok(groups.some(function (g) { return g.count >= 2; }));
});

test("dedupePrices removes duplicate seller+product", () => {
  const ctx = load();
  const M = ctx.Gheymat.Matching;
  const items = [
    { productId: "p1", sellerId: "s1", amount: 100, observedAt: "2024-01-01T00:00:00Z" },
    { productId: "p1", sellerId: "s1", amount: 90, observedAt: "2024-01-02T00:00:00Z" }
  ];
  const out = M.dedupePrices(items);
  assert.equal(out.length, 1);
  assert.equal(out[0].amount, 90);
});

test("canonicalKey stable", () => {
  const ctx = load();
  const M = ctx.Gheymat.Matching;
  const k1 = M.canonicalKey({ name: "Samsung Galaxy S21", brand: "Samsung" });
  const k2 = M.canonicalKey({ name: "Samsung Galaxy S21", brand: "Samsung" });
  assert.equal(k1, k2);
});