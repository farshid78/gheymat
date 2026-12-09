(function () {
    "use strict";
    var D = function(){ return (globalThis.Gheymat && globalThis.Gheymat.Domain) || {}; };

    function log(level, msg, meta) {
      if (typeof console === "undefined") return;
      var fn = console[level] || console.log;
      try { fn.call(console, "[gheymat]", msg, meta || ""); } catch (e) {}
    }

    // ---- Fetch client with timeout + retry ----
    function fetchWithTimeout(url, opts, timeoutMs) {
      opts = opts || {};
      timeoutMs = timeoutMs || 8000;
      var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
      var timer = null;
      var promise = fetch(url, Object.assign({}, opts, ctrl ? { signal: ctrl.signal } : {}));
      if (ctrl) {
        timer = setTimeout(function(){ try { ctrl.abort(); } catch(e){} }, timeoutMs);
      }
      return promise.finally(function(){ if (timer) clearTimeout(timer); });
    }

    function retry(fn, attempts, delayMs) {
      attempts = attempts || 2;
      delayMs = delayMs || 200;
      return new Promise(function(resolve, reject){
        var left = attempts;
        function run(){
          fn().then(resolve).catch(function(err){
            left--;
            if (left <= 0) return reject(err);
            setTimeout(run, delayMs);
          });
        }
        run();
      });
    }

    // ---- Currency normalization ----
    var FX = { IRR: 1, IRT: 10, USD: 500000, EUR: 550000 };
    function toIRR(amount, currency) {
      currency = (currency || "IRR").toUpperCase();
      var rate = FX[currency] || 1;
      return amount * rate;
    }
    function normalizeCurrency(amount, currency) {
      return { amount: Number(amount), currency: (currency || "IRR").toUpperCase(), amountIRR: toIRR(Number(amount), currency) };
    }

    // ---- Name normalization / brand extraction ----
    function normalizeProductName(name) {
      return String(name == null ? "" : name).trim().toLowerCase().replace(/\s+/g, " ");
    }
    function extractBrand(name) {
      var n = normalizeProductName(name);
      if (!n) return null;
      var parts = n.split(" ");
      // Heuristic: first token capitalized-ish; return first token
      return parts[0] || null;
    }

    // ---- Data quality rules ----
    function qualityCheck(item) {
      var errors = [];
      if (!item || typeof item !== "object") { errors.push("item not object"); return { ok: false, errors: errors }; }
      if (!item.productId && !item.name) errors.push("missing product identity");
      if (typeof item.amount !== "number" || isNaN(item.amount) || item.amount < 0) errors.push("invalid amount");
      if (item.amount > 1e12) errors.push("amount too large");
      if (!item.sellerId && !item.sellerName) errors.push("missing seller");
      if (!item.currency) errors.push("missing currency");
      return { ok: errors.length === 0, errors: errors };
    }

    // ---- Source adapter base ----
    function SourceAdapter(config) {
      config = config || {};
      this.id = config.id || "source_" + Math.random().toString(36).slice(2);
      this.name = config.name || this.id;
      this.enabled = config.enabled !== false;
      this.rateLimitMs = config.rateLimitMs || 0;
    }
    SourceAdapter.prototype.fetchRaw = function (query) { throw new Error("fetchRaw not implemented"); };
    SourceAdapter.prototype.parse = function (raw) { return raw; };
    SourceAdapter.prototype.normalize = function (items, adapterId) {
      var self = this;
      return (items || []).map(function (it) {
        var price = {
          productId: it.productId || null,
          name: it.name || null,
          brand: it.brand || extractBrand(it.name),
          sellerId: it.sellerId || null,
          sellerName: it.sellerName || null,
          amount: Number(it.amount),
          currency: it.currency || "IRR",
          sourceId: adapterId || self.id,
          observedAt: it.observedAt || new Date().toISOString(),
          isValid: true
        };
        var nc = normalizeCurrency(price.amount, price.currency);
        price.amountIRR = nc.amountIRR;
        return price;
      });
    };
    SourceAdapter.prototype.collect = function (query) {
      var self = this;
      if (!self.enabled) return Promise.resolve({ adapterId: self.id, items: [], skipped: true });
      var start = Date.now();
      return retry(function(){ return self.fetchRaw(query); }, 2, 200)
        .then(function(raw){ return self.parse(raw); })
        .then(function(parsed){ return self.normalize(parsed, self.id); })
        .then(function(items){
          var accepted = [], rejected = [];
          items.forEach(function(it){ var q = qualityCheck(it); if (q.ok) accepted.push(it); else rejected.push({ item: it, errors: q.errors }); });
          return { adapterId: self.id, items: accepted, rejected: rejected, durationMs: Date.now() - start };
        })
        .catch(function(err){
          log("warn", "adapter failed: " + self.id, err && err.message);
          return { adapterId: self.id, items: [], rejected: [], error: (err && err.message) || String(err), durationMs: Date.now() - start };
        });
    };

    // ---- Mock adapter for testing / unsupported sources ----
    function MockAdapter(config, data) {
      SourceAdapter.call(this, config);
      this._data = data || [];
      this.shouldFail = config.shouldFail || false;
    }
    MockAdapter.prototype = Object.create(SourceAdapter.prototype);
    MockAdapter.prototype.constructor = MockAdapter;
    MockAdapter.prototype.fetchRaw = function (query) {
      if (this.shouldFail) return Promise.reject(new Error("mock failure"));
      // The demo source has no server-side search, so it filters its fixed data locally.
      var q = normalizeProductName(query);
      if (!q) return Promise.resolve(this._data);
      return Promise.resolve((this._data || []).filter(function (it) {
        return normalizeProductName(it && it.name).indexOf(q) !== -1;
      }));
    };
    MockAdapter.prototype.parse = function (raw) { return raw; };

    // ---- Pipeline ----
    function CollectionPipeline(adapters) {
      this.adapters = adapters || [];
    }
    CollectionPipeline.prototype.run = function (query) {
      var self = this;
      return Promise.all(self.adapters.map(function (a){ return a.collect(query); })).then(function (results) {
        var allItems = [];
        results.forEach(function (r){ (r.items || []).forEach(function (it){ allItems.push(it); }); });
        return { query: query, results: results, items: allItems, total: allItems.length };
      });
    };

    // ---- Product matching (basic) ----
    function matchKey(item) {
      return normalizeProductName(item.name || item.productName || "") + "|" + (item.brand || "");
    }
    function groupMatches(items) {
      var groups = {};
      (items || []).forEach(function (it) {
        var k = matchKey(it);
        if (!groups[k]) groups[k] = [];
        groups[k].push(it);
      });
      return Object.keys(groups).map(function (k){ return { key: k, items: groups[k] }; });
    }

    var CollectorNS = {
      SourceAdapter: SourceAdapter,
      MockAdapter: MockAdapter,
      fetchWithTimeout: fetchWithTimeout,
      retry: retry,
      normalizeCurrency: normalizeCurrency,
      normalizeProductName: normalizeProductName,
      extractBrand: extractBrand,
      qualityCheck: qualityCheck,
      toIRR: toIRR,
      CollectionPipeline: CollectionPipeline,
      matchKey: matchKey,
      groupMatches: groupMatches
    };
    var root = (typeof globalThis !== "undefined") ? globalThis : (typeof window !== "undefined" ? window : this);
    root.Gheymat = root.Gheymat || {};
    root.Gheymat.Collector = CollectorNS;
  })();
