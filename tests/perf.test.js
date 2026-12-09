const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const { loadModules } = require("./helpers/load");
function load() {
  const { ctx } = loadModules(["gheymat-perf.js"]);
  return ctx;
}

test("cache set/get", () => {
  const ctx = load();
  const P = ctx.Gheymat.Perf;
  P.cacheSet("k", 42, 1000);
  assert.equal(P.cacheGet("k"), 42);
});

test("cache expiry", async () => {
  const ctx = load();
  const P = ctx.Gheymat.Perf;
  P.cacheSet("k2", 7, 1);
  await new Promise(function (r) { setTimeout(r, 5); });
  assert.equal(P.cacheGet("k2"), undefined);
});

test("debounce", async () => {
  const ctx = load();
  const P = ctx.Gheymat.Perf;
  var calls = 0;
  var d = P.debounce(function () { calls++; }, 10);
  d(); d(); d();
  await new Promise(function (r) { setTimeout(r, 30); });
  assert.equal(calls, 1);
});

test("throttle", () => {
  const ctx = load();
  const P = ctx.Gheymat.Perf;
  var calls = 0;
  var t = P.throttle(function () { calls++; }, 1000);
  t(); t(); t();
  assert.equal(calls, 1);
});

test("trimArray", () => {
  const ctx = load();
  const P = ctx.Gheymat.Perf;
  var arr = [1,2,3,4,5];
  var out = P.trimArray(arr, 3);
  assert.deepEqual(out, [3,4,5]);
});

test("chunkedRun", async () => {
  const ctx = load();
  const P = ctx.Gheymat.Perf;
  var sum = 0;
  await new Promise(function (resolve) {
    P.chunkedRun([1,2,3], function (x) { sum += x; }, 2, resolve);
  });
  assert.equal(sum, 6);
});

test("memoize", () => {
  const ctx = load();
  const P = ctx.Gheymat.Perf;
  var calls = 0;
  var m = P.memoize(function (k) { calls++; return k.toUpperCase(); });
  assert.equal(m("a"), "A");
  assert.equal(m("a"), "A");
  assert.equal(calls, 1);
});