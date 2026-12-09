const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadModules() {
  const { loadModules } = require("./helpers/load");
  const { ctx } = loadModules(["gheymat-domain.js", "gheymat-storage.js"]);
  return ctx;
}

test("in-memory storage CRUD", async () => {
  const ctx = loadModules();
  const st = new ctx.Gheymat.Storage.InMemoryStorage();
  await st.put("products", "1", { id: "1", name: "A" });
  const v = await st.get("products", "1");
  assert.equal(v.name, "A");
  const all = await st.all("products");
  assert.equal(all.length, 1);
  await st.del("products", "1");
  const v2 = await st.get("products", "1");
  assert.equal(v2, null);
});

test("product repository with in-memory storage", async () => {
  const ctx = loadModules();
  const st = new ctx.Gheymat.Storage.InMemoryStorage();
  const repo = ctx.Gheymat.Storage.createProductRepository(st);
  const D = ctx.Gheymat.Domain;
  const p = await repo.save(new D.Product({ name: "Laptop" }));
  assert.ok(p.id);
  const found = await repo.findById(p.id);
  assert.equal(found.name, "Laptop");
  const list = await repo.findAll();
  assert.equal(list.length, 1);
  await repo.delete(p.id);
  const list2 = await repo.findAll();
  assert.equal(list2.length, 0);
});

test("price history via repository", async () => {
  const ctx = loadModules();
  const st = new ctx.Gheymat.Storage.InMemoryStorage();
  const repo = ctx.Gheymat.Storage.createPriceRepository(st);
  const D = ctx.Gheymat.Domain;
  const pr = await repo.save(new D.Price({ productId: "p1", sellerId: "s1", amount: 100 }));
  assert.ok(pr.id);
  const found = await repo.findByProduct("p1");
  assert.equal(found.length, 1);
  assert.equal(found[0].amount, 100);
});

test("watchlist and alert repositories", async () => {
  const ctx = loadModules();
  const st = new ctx.Gheymat.Storage.InMemoryStorage();
  const wrepo = ctx.Gheymat.Storage.createWatchlistRepository(st);
  const arepo = ctx.Gheymat.Storage.createAlertRepository(st);
  const D = ctx.Gheymat.Domain;
  const w = await wrepo.save(new D.WatchlistItem({ productId: "p1" }));
  assert.ok(w.id);
  const alerts = await arepo.findAll();
  assert.equal(alerts.length, 0);
  const a = await arepo.save(new D.PriceAlert({ productId: "p1", targetPrice: 50 }));
  assert.ok(a.id);
  await wrepo.delete(w.id);
  const ws = await wrepo.findAll();
  assert.equal(ws.length, 0);
});

test("price findByProduct unwraps IndexedDB index records", async () => {
  const ctx = loadModules();
  const S = ctx.Gheymat.Storage;
  const D = ctx.Gheymat.Domain;
  const base = new S.InMemoryStorage();
  // IndexedDB index.getAll returns stored records wrapped as { _k, v }.
  const wrappedDriver = {
    put: (name, key, value) => base.put(name, key, value),
    all: (name) => base.all(name),
    allByIndex: (store, index, value) =>
      base.all(store).then((list) =>
        list.map((v) => ({ _k: v.id, v })).filter((row) => row.v[index] === value)
      ),
  };
  const repo = S.createPriceRepository(wrappedDriver);
  await repo.save(new D.Price({ productId: "p1", sellerId: "s1", amount: 100 }));
  await repo.save(new D.Price({ productId: "p2", sellerId: "s2", amount: 200 }));
  const found = await repo.findByProduct("p1");
  assert.equal(found.length, 1);
  assert.equal(found[0].amount, 100);
});

test("export data produces JSON", async () => {
  const ctx = loadModules();
  const st = new ctx.Gheymat.Storage.InMemoryStorage();
  const repo = ctx.Gheymat.Storage.createProductRepository(st);
  const D = ctx.Gheymat.Domain;
  await repo.save(new D.Product({ name: "X" }));
  const json = await ctx.Gheymat.Storage.exportData(st);
  const obj = JSON.parse(json);
  assert.equal(obj.products.length, 1);
  assert.equal(obj.version, 1);
});