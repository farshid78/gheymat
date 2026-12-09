(function () {
    "use strict";

    var SENSITIVE_KEYS = ["password", "token", "secret", "apiKey", "api_key", "auth", "credential"];

    function escapeHtml(s) {
      return String(s == null ? "" : s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    }

    function sanitizeText(s, maxLen) {
      maxLen = maxLen || 1000;
      var out = String(s == null ? "" : s);
      // strip control chars
      out = out.replace(/[\u0000-\u001f\u007f]/g, "");
      if (out.length > maxLen) out = out.slice(0, maxLen);
      return out;
    }

    function isValidUrl(url) {
      if (typeof url !== "string" || !url) return false;
      try {
        var u = new URL(url, (typeof location !== "undefined" ? location.href : "http://localhost/"));
        return u.protocol === "http:" || u.protocol === "https:" || u.protocol === "data:";
      } catch (e) {
        return false;
      }
    }

    function isSensitiveKey(key) {
      var k = String(key || "").toLowerCase();
      return SENSITIVE_KEYS.some(function (s) { return k.indexOf(s) !== -1; });
    }

    function redact(obj) {
      if (obj === null || typeof obj !== "object") return obj;
      if (Array.isArray(obj)) return obj.map(redact);
      var out = {};
      Object.keys(obj).forEach(function (k) {
        if (isSensitiveKey(k)) out[k] = "[REDACTED]";
        else out[k] = redact(obj[k]);
      });
      return out;
    }

    function safeLog() {
      var args = Array.prototype.slice.call(arguments);
      var safe = args.map(function (a) {
        if (a && typeof a === "object") return redact(a);
        return a;
      });
      if (typeof console !== "undefined") {
        try { console.log.apply(console, safe); } catch (e) {}
      }
    }

    function validateInput(value, rules) {
      rules = rules || {};
      var errors = [];
      if (rules.required && (value === null || value === undefined || String(value).trim() === "")) {
        errors.push("required");
      }
      if (rules.minLength && String(value || "").length < rules.minLength) errors.push("minLength");
      if (rules.maxLength && String(value || "").length > rules.maxLength) errors.push("maxLength");
      if (rules.pattern && !rules.pattern.test(String(value || ""))) errors.push("pattern");
      if (rules.type === "number" && isNaN(Number(value))) errors.push("notNumber");
      if (rules.type === "url" && !isValidUrl(value)) errors.push("invalidUrl");
      return { ok: errors.length === 0, errors: errors };
    }

    function secureStore(key, value) {
      // Avoid storing sensitive data in plain localStorage; only allow non-sensitive
      if (isSensitiveKey(key)) return false;
      try { localStorage.setItem("gheymat.secure." + key, JSON.stringify(value)); return true; } catch (e) { return false; }
    }
    function secureLoad(key) {
      if (isSensitiveKey(key)) return null;
      try { return JSON.parse(localStorage.getItem("gheymat.secure." + key)); } catch (e) { return null; }
    }
    function secureRemove(key) {
      try { localStorage.removeItem("gheymat.secure." + key); } catch (e) {}
    }

    var SecurityNS = {
      escapeHtml: escapeHtml,
      sanitizeText: sanitizeText,
      isValidUrl: isValidUrl,
      redact: redact,
      safeLog: safeLog,
      validateInput: validateInput,
      secureStore: secureStore,
      secureLoad: secureLoad,
      secureRemove: secureRemove
    };
    var root = (typeof globalThis !== "undefined") ? globalThis : (typeof window !== "undefined" ? window : this);
    root.Gheymat = root.Gheymat || {};
    root.Gheymat.Security = SecurityNS;
  })();

  (function () {
    var DICT = {
      en: {
        "nav.home": "Home",
        "nav.search": "Search",
        "nav.watchlist": "Watchlist",
        "nav.alerts": "Alerts",
        "nav.settings": "Settings",
        "btn.search": "Search",
        "btn.addWatch": "Add to watchlist",
        "btn.alert": "Price alert",
        "empty.search": "No results. Search for a product.",
        "label.price": "Price",
        "label.seller": "Seller",
        "label.source": "Source"
      },
      fa: {
        "nav.home": "خانه",
        "nav.search": "جستجو",
        "nav.watchlist": "علاقه‌مندی‌ها",
        "nav.alerts": "هشدارها",
        "nav.settings": "تنظیمات",
        "btn.search": "جستجو",
        "btn.addWatch": "افزودن به علاقه‌مندی‌ها",
        "btn.alert": "هشدار قیمت",
        "empty.search": "نتیجه‌ای نیست. نام محصول را جستجو کنید.",
        "label.price": "قیمت",
        "label.seller": "فروشنده",
        "label.source": "منبع"
      }
    };
    function t(key, lang) {
      lang = lang || "fa";
      if (DICT[lang] && DICT[lang][key]) return DICT[lang][key];
      if (DICT.fa && DICT.fa[key]) return DICT.fa[key];
      return key;
    }
    var root = (typeof globalThis !== "undefined") ? globalThis : (typeof window !== "undefined" ? window : this);
    root.Gheymat = root.Gheymat || {};
    root.Gheymat.I18N = { t: t, DICT: DICT };
  })();
