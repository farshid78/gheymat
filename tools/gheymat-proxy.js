/*
 * Local data proxy for Gheymat.
 *
 * Browsers block cross-origin reads (CORS) from Iranian price APIs, so a page
 * opened from disk cannot call them. This small server fetches Torob's public
 * search API without CORS, maps the rows to the app format, and serves them
 * with "Access-Control-Allow-Origin: *" on 127.0.0.1 only.
 *
 *   node tools/gheymat-proxy.js
 *
 * Then add this source in the app: http://127.0.0.1:8787/search
 * Torob lists shop prices (including Digikala) for each product.
 */
"use strict";

const http = require("http");

const PORT = Number(process.env.GHEYMAT_PROXY_PORT || 8787);
const HOST = "127.0.0.1";
const TIMEOUT_MS = 10000;
const CACHE_MS = 60000;
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36";

function mapTorobItem(row) {
  if (!row || typeof row !== "object") return null;
  const name = String(row.name1 || row.name2 || "").trim();
  const toman = Number(row.price);
  if (!name || !isFinite(toman) || toman <= 0) return null;
  const seller = String(row.shop_text || "").replace(/^در\s+/, "").trim() || "Torob";
  return {
    productId: row.random_key ? "torob:" + row.random_key : "torob:" + name,
    name: name,
    brand: null,
    sellerId: "torob:" + seller,
    sellerName: seller,
    amount: toman,
    currency: "IRT", // Torob shows Toman
    amountIRR: toman * 10,
    sourceId: "torob",
    observedAt: new Date().toISOString(),
    isValid: true,
    url: row.web_client_absolute_url || null
  };
}

function mapTorobPayload(payload) {
  const rows = (payload && Array.isArray(payload.results)) ? payload.results : [];
  return rows.map(mapTorobItem).filter(Boolean);
}

async function fetchTorob(query) {
  const url = "https://api.torob.com/v4/base-product/search/?page=0&size=20&q=" + encodeURIComponent(query);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: ctrl.signal });
    if (!res.ok) throw new Error("torob http " + res.status);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function createServer() {
  const cache = new Map();

  return http.createServer(async (req, res) => {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store"
    };
    if (req.method === "OPTIONS") { res.writeHead(204, cors); res.end(); return; }

    let url;
    try { url = new URL(req.url, "http://" + HOST + ":" + PORT); } catch (e) { url = null; }
    if (!url) { res.writeHead(400, Object.assign({ "Content-Type": "application/json" }, cors)); res.end(JSON.stringify({ error: "bad request" })); return; }

    if (url.pathname === "/health") {
      res.writeHead(200, Object.assign({ "Content-Type": "application/json" }, cors));
      res.end(JSON.stringify({ ok: true, source: "torob" }));
      return;
    }
    if (url.pathname !== "/search") {
      res.writeHead(404, Object.assign({ "Content-Type": "application/json" }, cors));
      res.end(JSON.stringify({ error: "not found", endpoints: ["/health", "/search?q=..."] }));
      return;
    }

    const q = String(url.searchParams.get("q") || "").trim().slice(0, 200);
    if (!q) {
      res.writeHead(400, Object.assign({ "Content-Type": "application/json" }, cors));
      res.end(JSON.stringify({ error: "empty query" }));
      return;
    }

    try {
      const hit = cache.get(q);
      let items;
      if (hit && Date.now() - hit.at < CACHE_MS) {
        items = hit.items;
      } else {
        items = mapTorobPayload(await fetchTorob(q));
        cache.set(q, { at: Date.now(), items: items });
        if (cache.size > 100) cache.delete(cache.keys().next().value);
      }
      res.writeHead(200, Object.assign({ "Content-Type": "application/json; charset=utf-8" }, cors));
      res.end(JSON.stringify({ items: items, source: "torob", count: items.length }));
    } catch (e) {
      const msg = e && e.name === "AbortError" ? "torob timeout" : ((e && e.message) || "torob failed");
      res.writeHead(502, Object.assign({ "Content-Type": "application/json" }, cors));
      res.end(JSON.stringify({ error: msg }));
    }
  });
}

if (require.main === module) {
  createServer().listen(PORT, HOST, () => {
    console.log("Gheymat proxy on http://" + HOST + ":" + PORT + "/search?q=...");
    console.log("Add this URL as a source in the app.");
  });
}

module.exports = { createServer, mapTorobItem, mapTorobPayload, PORT, HOST };
