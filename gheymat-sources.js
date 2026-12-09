(function () {
    "use strict";
    var C = function(){ return (globalThis.Gheymat && globalThis.Gheymat.Collector) || {}; };

    // Adapter for sources without verified/legal access: explicitly unsupported.
    function UnsupportedAdapter(config) {
      var CA = C();
      var base = new (CA.SourceAdapter || function(cfg){ this.id=cfg.id; this.name=cfg.name; this.enabled=false; })(config);
      Object.assign(this, base);
      this.id = (config && config.id) || this.id;
      this.name = (config && config.name) || this.name;
      this.enabled = false;
      this.status = "unsupported";
      this.reason = (config && config.reason) || "No verified legal access/API";
    }
    var CA = C();
    if (CA.SourceAdapter) {
      UnsupportedAdapter.prototype = Object.create(CA.SourceAdapter.prototype);
      UnsupportedAdapter.prototype.constructor = UnsupportedAdapter;
    }
    UnsupportedAdapter.prototype.fetchRaw = function () { throw new Error("unsupported source: " + this.id); };
    UnsupportedAdapter.prototype.collect = function () {
      return Promise.resolve({ adapterId: this.id, items: [], rejected: [], skipped: true, unsupported: true, reason: this.reason, durationMs: 0 });
    };

    // Experimental adapter for a public JSON endpoint (disabled by default).
    // Expected JSON shape (array or {items|results}):
    // [ { "name": "Product", "amount": 1000, "currency": "IRR",
    //     "sellerName": "Seller", "brand": "Brand", "productId": "p1" } ]
    // Or an object with items/results array. amountIRR is computed if missing.
    function GenericJsonAdapter(config) {
      var base = new (CA.SourceAdapter || function(cfg){ this.id=cfg.id; this.name=cfg.name; this.enabled=false; })(config);
      Object.assign(this, base);
      this.id = (config && config.id) || this.id;
      this.name = (config && config.name) || this.name;
      this.url = (config && config.url) || null;
      this.enabled = !!(config && config.enabled);
      this.status = (config && config.status) || "experimental";
      this.mapItem = (config && config.mapItem) || function (x){ return x; };
    }
    if (CA.SourceAdapter) {
      GenericJsonAdapter.prototype = Object.create(CA.SourceAdapter.prototype);
      GenericJsonAdapter.prototype.constructor = GenericJsonAdapter;
    }
    GenericJsonAdapter.prototype.fetchRaw = function (query) {
      if (!this.url) return Promise.reject(new Error("no url"));
      var fetchFn = CA.fetchWithTimeout || fetch;
      // Keep an existing query string: ...?a=1 must become ...?a=1&q=..., not ...?a=1?q=...
      var sep = this.url.indexOf("?") === -1 ? "?" : "&";
      return fetchFn(this.url + (query ? (sep + "q=" + encodeURIComponent(query)) : ""), {}, 8000).then(function (r) {
        if (!r.ok) throw new Error("http " + r.status);
        return r.json();
      });
    };
    GenericJsonAdapter.prototype.parse = function (raw) {
      if (Array.isArray(raw)) return raw;
      if (raw && Array.isArray(raw.items)) return raw.items;
      if (raw && Array.isArray(raw.results)) return raw.results;
      return [];
    };
    GenericJsonAdapter.prototype.normalize = function (items, adapterId) {
      var self = this;
      return (items || []).map(function (it) {
        var m = self.mapItem(it) || {};
        var nc = null;
        try { var C = (globalThis.Gheymat && globalThis.Gheymat.Collector); if (C && C.normalizeCurrency) nc = C.normalizeCurrency(m.amount, m.currency); } catch (e) {}
        return {
          productId: m.productId || null,
          name: m.name || m.productName || null,
          brand: m.brand || null,
          sellerId: m.sellerId || null,
          sellerName: m.sellerName || null,
          amount: Number(m.amount),
          currency: (m.currency || "IRR").toUpperCase(),
          amountIRR: (nc ? nc.amountIRR : (m.amountIRR != null ? m.amountIRR : Number(m.amount))),
          sourceId: adapterId || self.id,
          observedAt: m.observedAt || new Date().toISOString(),
          isValid: true,
          url: m.url || m.web_client_absolute_url || null
        };
      });
    };

    // Registry of known sources (verified status).
    var SOURCES = [
      { id: "mock-demo", name: "Mock Demo Source", status: "mock", enabled: true,
        adapter: new (CA.MockAdapter || function(){ this.id="mock-demo"; this.enabled=true; })( { id: "mock-demo", name: "Mock Demo Source", enabled: true }, [
          { name: "گوشی نمونه", amount: 10000000, currency: "IRR", sellerName: "فروشنده نمونه" },
          { name: "لپ‌تاپ نمونه", amount: 50000000, currency: "IRR", sellerName: "فروشنده نمونه ۲" }
        ])
      },
      { id: "digikala", name: "Digikala", status: "unsupported", enabled: false,
        reason: "No verified public API; scraping not permitted",
        adapter: null },
      { id: "torob", name: "Torob", status: "unsupported", enabled: false,
        reason: "No verified public API; scraping not permitted",
        adapter: null },
      { id: "emalls", name: "Emalls", status: "unsupported", enabled: false,
        reason: "No verified public API; scraping not permitted",
        adapter: null }
    ];

    // Persisted enabled state for built-in sources.
    function loadEnabledState() {
      try {
        var raw = localStorage.getItem("gheymat.sourceEnabled");
        if (raw) {
          var st = JSON.parse(raw);
          SOURCES.forEach(function (s) {
            if (st && typeof st[s.id] === "boolean") {
              s.enabled = st[s.id];
              if (s.adapter) s.adapter.enabled = st[s.id];
            }
          });
        }
      } catch (e) {}
    }
    function saveEnabledState() {
      try {
        var st = {};
        SOURCES.forEach(function (s) { st[s.id] = !!s.enabled; });
        localStorage.setItem("gheymat.sourceEnabled", JSON.stringify(st));
      } catch (e) {}
    }
    function toggleSource(id) {
      var target = null;
      SOURCES.forEach(function (s) { if (s.id === id) target = s; });
      if (!target) return false;
      // Unsupported sources have no adapter: enabling them would only mislead the UI.
      if (!target.adapter) return false;
      target.enabled = !target.enabled;
      target.adapter.enabled = target.enabled;
      saveEnabledState();
      return true;
    }
    // Build adapters list for pipeline (all built-in sources, for backward compat/tests).
    function buildAdapters() {
      var adapters = [];
      SOURCES.forEach(function (s) {
        if (s.adapter) {
          adapters.push(s.adapter);
        } else if (s.status === "unsupported") {
          adapters.push(new UnsupportedAdapter({ id: s.id, name: s.name, reason: s.reason }));
        }
      });
      return adapters;
    }
    // Build only enabled adapters (built-in + user sources) for actual collection.
    function buildAllAdapters(userSources) {
      var adapters = [];
      SOURCES.forEach(function (s) {
        if (!s.enabled) return;
        if (s.adapter) {
          s.adapter.enabled = true;
          adapters.push(s.adapter);
        } else if (s.status === "unsupported") {
          // unsupported sources are never enabled by default; skip if disabled
        }
      });
      (userSources || []).forEach(function (u) {
        if (!u || u.enabled === false) return;
        var ga = new GenericJsonAdapter({ id: u.id, name: u.name, url: u.url, enabled: true, status: "user" });
        adapters.push(ga);
      });
      return adapters;
    }
    function listSources() { return SOURCES.map(function (s){ return { id: s.id, name: s.name, status: s.status, reason: s.reason || null, enabled: (s.adapter ? s.adapter.enabled : !!s.enabled), builtin: true }; }); }
    loadEnabledState();

    var SourcesNS = {
      UnsupportedAdapter: UnsupportedAdapter,
      GenericJsonAdapter: GenericJsonAdapter,
      SOURCES: SOURCES,
      buildAdapters: buildAdapters,
      buildAllAdapters: buildAllAdapters,
      listSources: listSources,
      toggleSource: toggleSource,
      loadEnabledState: loadEnabledState
    };
    var root = (typeof globalThis !== "undefined") ? globalThis : (typeof window !== "undefined" ? window : this);
    root.Gheymat = root.Gheymat || {};
    root.Gheymat.Sources = SourcesNS;
  })();
