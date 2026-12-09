(function () {
    "use strict";

    // ---- In-memory cache with TTL ----
    var cache = {};
    function cacheSet(key, value, ttlMs) {
      ttlMs = ttlMs || 60000;
      cache[key] = { value: value, expires: Date.now() + ttlMs };
    }
    function cacheGet(key) {
      var e = cache[key];
      if (!e) return undefined;
      if (Date.now() > e.expires) { delete cache[key]; return undefined; }
      return e.value;
    }
    function cacheClear() { cache = {}; }
    function cacheDelete(key) { delete cache[key]; }

    // ---- Debounce / throttle ----
    function debounce(fn, ms) {
      ms = ms || 200;
      var timer = null;
      return function () {
        var ctx = this, args = arguments;
        if (timer) clearTimeout(timer);
        timer = setTimeout(function () { timer = null; fn.apply(ctx, args); }, ms);
      };
    }
    function throttle(fn, ms) {
      ms = ms || 200;
      var last = 0, timer = null;
      return function () {
        var ctx = this, args = arguments, now = Date.now();
        if (now - last >= ms) {
          last = now;
          fn.apply(ctx, args);
        } else if (!timer) {
          timer = setTimeout(function () {
            timer = null; last = Date.now();
            fn.apply(ctx, args);
          }, ms - (now - last));
        }
      };
    }

    // ---- Lazy loading via IntersectionObserver ----
    function lazyLoad(elements, callback) {
      elements = elements || [];
      if (typeof IntersectionObserver === "undefined") {
        elements.forEach(function (el) { callback(el); });
        return;
      }
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            callback(entry.target);
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: "100px" });
      elements.forEach(function (el) { io.observe(el); });
    }

    // ---- Background chunked runner ----
    function chunkedRun(items, fn, chunkSize, onDone) {
      items = items || [];
      chunkSize = chunkSize || 50;
      var i = 0;
      function step() {
        var end = Math.min(i + chunkSize, items.length);
        for (; i < end; i++) fn(items[i], i);
        if (i < items.length) {
          setTimeout(step, 0);
        } else if (typeof onDone === "function") {
          onDone();
        }
      }
      step();
    }

    // ---- Memory management ----
    function trimArray(arr, max) {
      max = max || 1000;
      if (!Array.isArray(arr)) return arr;
      if (arr.length <= max) return arr;
      return arr.slice(arr.length - max);
    }

    // ---- Memoize ----
    function memoize(fn) {
      var memo = {};
      return function (key) {
        if (Object.prototype.hasOwnProperty.call(memo, key)) return memo[key];
        var r = fn(key);
        memo[key] = r;
        return r;
      };
    }

    var PerfNS = {
      cacheSet: cacheSet,
      cacheGet: cacheGet,
      cacheClear: cacheClear,
      cacheDelete: cacheDelete,
      debounce: debounce,
      throttle: throttle,
      lazyLoad: lazyLoad,
      chunkedRun: chunkedRun,
      trimArray: trimArray,
      memoize: memoize
    };
    var root = (typeof globalThis !== "undefined") ? globalThis : (typeof window !== "undefined" ? window : this);
    root.Gheymat = root.Gheymat || {};
    root.Gheymat.Perf = PerfNS;
  })();
