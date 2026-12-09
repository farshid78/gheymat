const test = require("node:test");
const assert = require("node:assert/strict");
const { mapTorobItem, mapTorobPayload } = require("../tools/gheymat-proxy");

test("torob row maps to an IRT price with IRR total", () => {
  const out = mapTorobItem({
    random_key: "abc",
    name1: "گوشی اپل iPhone 17",
    price: 387999000,
    shop_text: "در تکنولایف"
  });
  assert.equal(out.name, "گوشی اپل iPhone 17");
  assert.equal(out.amount, 387999000);
  assert.equal(out.currency, "IRT");
  assert.equal(out.amountIRR, 3879990000);
  assert.equal(out.sellerName, "تکنولایف");
  assert.equal(out.productId, "torob:abc");
  assert.equal(out.sourceId, "torob");
});

test("torob rows without a name or price are dropped", () => {
  const out = mapTorobPayload({
    results: [
      { name1: "", price: 1000 },
      { name1: "کالا", price: 0 },
      { name1: "کالا", price: -5 },
      { name1: "کالا", price: "x" },
      { name1: "کالا", price: 5000 }
    ]
  });
  assert.equal(out.length, 1);
  assert.equal(out[0].amount, 5000);
});

test("payload without results gives an empty list", () => {
  assert.deepEqual(mapTorobPayload({}), []);
  assert.deepEqual(mapTorobPayload(null), []);
});
