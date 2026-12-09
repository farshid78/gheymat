(function () {
    "use strict";

    function levenshtein(a, b) {
      a = String(a == null ? "" : a);
      b = String(b == null ? "" : b);
      if (a === b) return 0;
      if (!a.length) return b.length;
      if (!b.length) return a.length;
      var prev = new Array(b.length + 1);
      var cur = new Array(b.length + 1);
      for (var j = 0; j <= b.length; j++) prev[j] = j;
      for (var i = 1; i <= a.length; i++) {
        cur[0] = i;
        for (var j2 = 1; j2 <= b.length; j2++) {
          var cost = a.charAt(i - 1) === b.charAt(j2 - 1) ? 0 : 1;
          cur[j2] = Math.min(prev[j2] + 1, cur[j2 - 1] + 1, prev[j2 - 1] + cost);
        }
        var tmp = prev; prev = cur; cur = tmp;
      }
      return prev[b.length];
    }

    function similarity(a, b) {
      a = String(a == null ? "" : a).toLowerCase().trim();
      b = String(b == null ? "" : b).toLowerCase().trim();
      if (!a && !b) return 1;
      if (!a || !b) return 0;
      var maxLen = Math.max(a.length, b.length);
      if (maxLen === 0) return 1;
      return 1 - (levenshtein(a, b) / maxLen);
    }

    function normalizeSeller(name) {
      var s = String(name == null ? "" : name).trim().toLowerCase();
      s = s.replace(/\s+/g, " ");
      // Remove common suffixes/prefixes
      s = s.replace(/(shop|store|seller|فروشگاه|فروشنده)\b/gi, "").trim();
      return s || null;
    }

    function extractBrandModel(name) {
      var n = String(name == null ? "" : name).trim();
      if (!n) return { brand: null, model: null };
      var parts = n.split(/\s+/);
      var brand = parts.length ? parts[0] : null;
      var model = parts.slice(1).join(" ") || null;
      return { brand: brand, model: model };
    }

    function canonicalKey(item) {
      var name = String(item && (item.name || item.productName) || "").toLowerCase().trim();
      var brand = (item && item.brand) ? String(item.brand).toLowerCase().trim() : extractBrandModel(name).brand;
      var model = (item && item.model) ? String(item.model).toLowerCase().trim() : extractBrandModel(name).model;
      return (brand || "") + "|" + (model || name);
    }

    function matchScore(a, b) {
      var nameSim = similarity(a.name || a.productName, b.name || b.productName);
      var brandMatch = (a.brand && b.brand && String(a.brand).toLowerCase() === String(b.brand).toLowerCase()) ? 1 : 0;
      var modelMatch = (a.model && b.model && String(a.model).toLowerCase() === String(b.model).toLowerCase()) ? 1 : 0;
      // weighted
      return Math.min(1, nameSim * 0.6 + brandMatch * 0.25 + modelMatch * 0.15);
    }

    var MATCH_THRESHOLD = 0.72;

    function groupMatches(items, threshold) {
      threshold = (typeof threshold === "number") ? threshold : MATCH_THRESHOLD;
      var groups = [];
      (items || []).forEach(function (it) {
        var placed = false;
        for (var g = 0; g < groups.length; g++) {
          var rep = groups[g].representative;
          if (matchScore(it, rep) >= threshold) {
            groups[g].items.push(it);
            groups[g].confidence = Math.max(groups[g].confidence, matchScore(it, rep));
            placed = true;
            break;
          }
        }
        if (!placed) {
          groups.push({ representative: it, items: [it], confidence: 1 });
        }
      });
      return groups.map(function (g) {
        return { key: canonicalKey(g.representative), items: g.items, confidence: g.confidence, count: g.items.length };
      });
    }

    function dedupePrices(items) {
      var seen = {};
      var out = [];
      (items || []).forEach(function (it) {
        var key = (it.productId || canonicalKey(it)) + "|" + (it.sellerId || normalizeSeller(it.sellerName) || "");
        if (!seen[key]) {
          seen[key] = it;
          out.push(it);
        } else {
          // keep the one with later observedAt
          var prev = seen[key];
          var prevTime = prev.observedAt ? Date.parse(prev.observedAt) : 0;
          var curTime = it.observedAt ? Date.parse(it.observedAt) : 0;
          if (curTime >= prevTime) {
            seen[key] = it;
            // replace in out
            var idx = out.indexOf(prev);
            if (idx >= 0) out[idx] = it;
          }
        }
      });
      return out;
    }

    var MatchingNS = {
      levenshtein: levenshtein,
      similarity: similarity,
      normalizeSeller: normalizeSeller,
      extractBrandModel: extractBrandModel,
      canonicalKey: canonicalKey,
      matchScore: matchScore,
      groupMatches: groupMatches,
      dedupePrices: dedupePrices,
      MATCH_THRESHOLD: MATCH_THRESHOLD
    };
    var root = (typeof globalThis !== "undefined") ? globalThis : (typeof window !== "undefined" ? window : this);
    root.Gheymat = root.Gheymat || {};
    root.Gheymat.Matching = MatchingNS;
  })();
