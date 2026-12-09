(function () {
    "use strict";

    function toEntries(input) {
      if (Array.isArray(input)) return input.slice();
      if (input && Array.isArray(input.entries)) return input.entries.slice();
      return [];
    }

    function values(entries) {
      return toEntries(entries).map(function (e) { return Number(e.amountIRR != null ? e.amountIRR : e.amount); }).filter(function (v) { return !isNaN(v); });
    }

    function stats(entries) {
      var vals = values(entries);
      if (vals.length === 0) return { count: 0, min: null, max: null, avg: null, sum: 0 };
      var min = vals[0], max = vals[0], sum = 0;
      vals.forEach(function (v) { if (v < min) min = v; if (v > max) max = v; sum += v; });
      return { count: vals.length, min: min, max: max, avg: sum / vals.length, sum: sum };
    }

    function volatility(entries) {
      var vals = values(entries);
      if (vals.length < 2) return 0;
      var s = stats(entries);
      var mean = s.avg;
      var sq = 0;
      vals.forEach(function (v) { sq += Math.pow(v - mean, 2); });
      return Math.sqrt(sq / vals.length);
    }

    function trend(entries) {
      var vals = values(entries);
      if (vals.length < 2) return "stable";
      var first = vals[0];
      var last = vals[vals.length - 1];
      var delta = last - first;
      var pct = first ? (delta / first) : 0;
      if (pct > 0.02) return "up";
      if (pct < -0.02) return "down";
      return "stable";
    }

    function priceDrop(entries, thresholdPercent) {
      thresholdPercent = (typeof thresholdPercent === "number") ? thresholdPercent : 10;
      var vals = values(entries);
      if (vals.length < 2) return false;
      var min = Math.min.apply(null, vals);
      var max = Math.max.apply(null, vals);
      if (max === 0) return false;
      var dropPct = ((max - min) / max) * 100;
      return dropPct >= thresholdPercent;
    }

    function chartData(entries) {
      return toEntries(entries).map(function (e) {
        return { t: e.observedAt || e.date || null, v: Number(e.amountIRR != null ? e.amountIRR : e.amount) };
      });
    }

    function record(history, entry) {
      history = history || { entries: [] };
      if (!Array.isArray(history.entries)) history.entries = [];
      history.entries.push(Object.assign({}, entry, { observedAt: entry.observedAt || new Date().toISOString() }));
      return history;
    }

    function filterByDays(entries, days) {
      if (!days) return toEntries(entries);
      var cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
      return toEntries(entries).filter(function (e) {
        var t = e.observedAt || e.date;
        return !t || Date.parse(t) >= cutoff;
      });
    }

    // Is today's price cheap? Compare with the last N days, like a "real discount" check.
    // Returns null when the history is too short to judge.
    function verdict(entries, current, opts) {
      opts = opts || {};
      var days = opts.days || 30;
      var minSamples = opts.minSamples || 3;
      var cur = Number(current);
      if (!isFinite(cur)) return null;
      var rows = filterByDays(entries, days).map(function (e) {
        return Number(e.amountIRR != null ? e.amountIRR : e.amount);
      }).filter(function (v) { return isFinite(v); });
      if (rows.length < minSamples) return null;
      var min = rows[0], max = rows[0], sum = 0;
      rows.forEach(function (v) { if (v < min) min = v; if (v > max) max = v; sum += v; });
      var avg = sum / rows.length;
      var label, tone;
      var dayText = (days === 30) ? "۳۰" : String(days);
      if (max - min <= Math.max(1, min * 1e-9)) { label = "قیمت ثابت در " + dayText + " روز"; tone = "flat"; }
      else if (cur <= min) { label = "کمینهٔ " + dayText + " روز"; tone = "low"; }
      else if (cur <= min * 1.03) { label = "نزدیک کمینه"; tone = "lowish"; }
      else if (cur <= avg) { label = "معمولی"; tone = "normal"; }
      else if (cur <= avg * 1.1) { label = "کمی گران‌تر از معمول"; tone = "high"; }
      else { label = "گران‌تر از معمول"; tone = "high"; }
      return { label: label, tone: tone, min: min, max: max, avg: avg, count: rows.length };
    }

    var AnalyticsNS = {
      stats: stats,
      volatility: volatility,
      trend: trend,
      priceDrop: priceDrop,
      chartData: chartData,
      record: record,
      filterByDays: filterByDays,
      verdict: verdict
    };
    var root = (typeof globalThis !== "undefined") ? globalThis : (typeof window !== "undefined" ? window : this);
    root.Gheymat = root.Gheymat || {};
    root.Gheymat.Analytics = AnalyticsNS;
  })();
