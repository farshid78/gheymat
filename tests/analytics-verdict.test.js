const test = require("node:test");
const assert = require("node:assert/strict");
const { loadModules } = require("./helpers/load");

function A() {
  return loadModules(["gheymat-analytics.js"]).ctx.Gheymat.Analytics;
}
function daysAgo(n) {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString();
}
function e(amountIRR, n) {
  return { amountIRR: amountIRR, observedAt: daysAgo(n) };
}

test("verdict needs at least three samples", () => {
  const An = A();
  assert.equal(An.verdict([], 100), null);
  assert.equal(An.verdict([e(100, 2), e(120, 1)], 100), null);
  assert.ok(An.verdict([e(100, 2), e(120, 1), e(110, 0)], 100));
});

test("verdict: lowest of 30 days", () => {
  const An = A();
  const v = An.verdict([e(100, 10), e(300, 5), e(200, 1)], 90);
  assert.equal(v.tone, "low");
  assert.match(v.label, /کمینه/);
  assert.equal(v.min, 100);
  assert.equal(v.max, 300);
});

test("verdict: near the low", () => {
  const An = A();
  const v = An.verdict([e(100, 10), e(300, 5), e(200, 1)], 102);
  assert.equal(v.tone, "lowish");
});

test("verdict: normal and above normal", () => {
  const An = A();
  const rows = [e(100, 10), e(300, 5), e(200, 1)]; // avg 200
  assert.equal(An.verdict(rows, 195).tone, "normal");
  assert.equal(An.verdict(rows, 210).tone, "high");
  assert.match(An.verdict(rows, 210).label, /کمی گران/);
  assert.match(An.verdict(rows, 260).label, /گران‌تر از معمول/);
});

test("verdict: flat price is not called cheap", () => {
  const An = A();
  const v = An.verdict([e(100, 9), e(100, 4), e(100, 1)], 100);
  assert.equal(v.tone, "flat");
  assert.match(v.label, /ثابت/);
});

test("verdict ignores samples older than 30 days", () => {
  const An = A();
  const v = An.verdict([e(100, 45), e(300, 40), e(200, 2)], 150);
  assert.equal(v, null);
});

test("verdict falls back to amount when amountIRR is missing", () => {
  const An = A();
  const v = An.verdict([
    { amount: 100, observedAt: daysAgo(3) },
    { amount: 300, observedAt: daysAgo(2) },
    { amount: 200, observedAt: daysAgo(1) }
  ], 90);
  assert.equal(v.tone, "low");
  assert.equal(v.min, 100);
});
