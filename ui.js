(function () {
      "use strict";

      var STORAGE_THEME = "gheymat.theme";
      var STORAGE_SETTINGS = "gheymat.settings";
      var ROUTES = { HOME: "home", SEARCH: "search", WATCHLIST: "watchlist", ALERTS: "alerts", SETTINGS: "settings" };
      var state = {
        route: ROUTES.HOME,
        theme: "light",
        settings: { language: "fa", currency: "IRR" },
        watchlist: [],
        alerts: [],
        sources: [],
        userSources: [],
        search: { query: "", results: [], loading: false, error: null, page: 1, pageSize: 10 },
        analyticsHistory: {},
        db: null,
        repos: null
      };

      var searchToken = 0;

      function $(id) { return document.getElementById(id); }
      function _escapeHtml(s) {
        return String(s == null ? "" : s)
          .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
      }
      var escapeHtml = (window.Gheymat && window.Gheymat.Perf && window.Gheymat.Perf.memoize) ? window.Gheymat.Perf.memoize(_escapeHtml) : _escapeHtml;

      function loadSettings() {
        try {
          var raw = localStorage.getItem(STORAGE_SETTINGS);
          if (!raw) { try { var Sec2 = window.Gheymat && window.Gheymat.Security; if (Sec2 && Sec2.secureLoad) raw = JSON.stringify(Sec2.secureLoad("settings") || {}); } catch (e) {} }
          if (raw) state.settings = Object.assign({ language: "fa", currency: "IRR" }, JSON.parse(raw));
        } catch (e) { /* ignore corrupted */ }
        try {
          var t = localStorage.getItem(STORAGE_THEME);
          if (t === "dark" || t === "light") state.theme = t;
          else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) state.theme = "dark";
        } catch (e) { /* ignore */ }
      }

      function saveSettings() {
        try { localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(state.settings)); } catch (e) { /* ignore */ }
        try { var Sec = window.Gheymat && window.Gheymat.Security; if (Sec && Sec.secureStore) Sec.secureStore("settings", state.settings); } catch (e) {}
      }
      function applyLanguage() {
        var lang = (state.settings && state.settings.language) || "fa";
        document.documentElement.lang = lang;
        document.documentElement.dir = (lang === "en") ? "ltr" : "rtl";
        applyI18n();
      }

      function applyTheme() {
        document.documentElement.setAttribute("data-theme", state.theme);
        var btn = $("themeToggle");
        if (btn) {
          var isEn = (state.settings && state.settings.language) === "en";
          btn.textContent = state.theme === "dark" ? (isEn ? "Light" : "روشن") : (isEn ? "Dark" : "تاریک");
        }
      }

      function toggleTheme() {
        state.theme = state.theme === "dark" ? "light" : "dark";
        try { localStorage.setItem(STORAGE_THEME, state.theme); } catch (e) { /* ignore */ }
        applyTheme();
      }

      function drawChart(canvas, prices) {
        if (!canvas) return;
        var ctx = canvas.getContext("2d");
        var w = canvas.width, h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        var vals = (prices || []).map(function (p) { return Number(p.amountIRR != null ? p.amountIRR : p.amount); }).filter(function (v) { return !isNaN(v); });
        if (vals.length < 2) {
          ctx.fillStyle = "#94a3b8"; ctx.font = "12px sans-serif"; ctx.textAlign = "center";
          ctx.fillText("داده‌ای برای نمودار نیست", w / 2, h / 2);
          return;
        }
        var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
        var pad = 8;
        var xstep = (w - 2 * pad) / (vals.length - 1);
        ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--primary") || "#2563eb";
        ctx.lineWidth = 2;
        ctx.beginPath();
        vals.forEach(function (v, i) {
          var x = pad + i * xstep;
          var y = h - pad - ((v - min) / ((max - min) || 1)) * (h - 2 * pad);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
      }

      var DISPLAY_RATE = { IRR: 1, IRT: 10 };
      function toDisplayAmount(amount, currency) {
        var v = Number(amount);
        if (amount == null || !isFinite(v)) return null;
        var src = String(currency || "IRR").toUpperCase();
        var target = String((state.settings && state.settings.currency) || "IRR").toUpperCase();
        var irr = v * (DISPLAY_RATE[src] || 1);
        return irr / (DISPLAY_RATE[target] || 1);
      }
      function formatMoney(amount, currency) {
        var shown = toDisplayAmount(amount, currency);
        if (shown == null) return "—";
        var lang = (state.settings && state.settings.language) === "en" ? "en-US" : "fa-IR";
        var target = (state.settings && state.settings.currency) || "IRR";
        try {
          return new Intl.NumberFormat(lang).format(Math.round(shown)) + " " + target;
        } catch (e) {
          return Math.round(shown) + " " + target;
        }
      }

      function spinner() {
        return "<div class='empty' role='status' aria-live='polite'><div class='spinner' aria-hidden='true'></div><p>در حال بارگذاری…</p></div>";
      }

      function errorState(msg) {
        return "<div class='empty' role='alert'><h3>خطا</h3><p>" + escapeHtml(msg || "مشکلی رخ داد.") + "</p></div>";
      }

      function emptyState(title, msg) {
        return "<div class='empty'><h3>" + escapeHtml(title) + "</h3><p>" + escapeHtml(msg) + "</p></div>";
      }

      function showToast(msg) {
        try {
          var t = document.createElement("div");
          t.className = "toast";
          t.textContent = msg;
          document.body.appendChild(t);
          setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3000);
        } catch (e) {}
      }

      function activeAlerts() {
        return (state.alerts || []).filter(function (a) { return a && a.enabled && !a.triggered; });
      }

      function notifyTriggered(triggered) {
        if (!triggered || !triggered.length) return;
        var A = window.Gheymat && window.Gheymat.Alerts;
        var changed = [];
        var seen = {};
        var now = new Date().toISOString();
        triggered.forEach(function (t) {
          var a = t.alert;
          if (!a) return;
          // evaluateAll can return several prices for one alert; notify once.
          var key = a.id || (a.productId + "|" + a.type);
          if (seen[key]) return;
          seen[key] = true;
          a.triggered = true;
          a.lastTriggeredAt = now;
          changed.push(a);
          var label = (t.price && (t.price.name || t.price.productName)) || a.productId || "محصول";
          var msg = label + " به قیمت هدف رسید.";
          try { if (A && A.notify) A.notify("هشدار قیمت", msg); } catch (e) {}
          showToast("هشدار قیمت: " + msg);
        });
        if (state.repos && changed.length) {
          changed.forEach(function (a) { try { state.repos.alerts.save(a).catch(function () {}); } catch (e) {} });
          loadAlerts().then(function () { if (state.route === ROUTES.ALERTS) render(); });
        }
      }

      function evaluateWith(prices) {
        var A = window.Gheymat && window.Gheymat.Alerts;
        var alerts = activeAlerts();
        if (!A || !alerts.length || !prices || !prices.length) return;
        var triggered = [];
        try { triggered = A.evaluateAll(prices, alerts, {}); } catch (e) { return; }
        notifyTriggered(triggered);
      }

      function evaluateAlertsCurrent() {
        if (!activeAlerts().length) return;
        var prices = (state.search.results || []).slice();
        if (!state.repos || !state.repos.prices) { evaluateWith(prices); return; }
        var ids = {};
        activeAlerts().forEach(function (a) { if (a.productId) ids[a.productId] = true; });
        var keys = Object.keys(ids);
        Promise.all(keys.map(function (pid) {
          return state.repos.prices.findByProduct(pid).catch(function () { return []; });
        })).then(function (lists) {
          (lists || []).forEach(function (rows) { (rows || []).forEach(function (p) { prices.push(p); }); });
          evaluateWith(prices);
        }).catch(function () { evaluateWith(prices); });
      }

      function t(key) {
        var I = window.Gheymat && window.Gheymat.I18N;
        var lang = (state.settings && state.settings.language) || "fa";
        return I ? I.t(key, lang) : key;
      }
      function applyI18n() {
        try {
          document.querySelectorAll("[data-i18n]").forEach(function (el) {
            var key = el.getAttribute("data-i18n");
            el.textContent = t(key);
          });
        } catch (e) {}
      }

      // ---- Storage init ----
      function initStorage() {
        var S = (window.Gheymat && window.Gheymat.Storage);
        if (!S) return Promise.resolve();
        return S.createStorage().then(function (driver) {
          state.db = driver;
          state.repos = {
            products: S.createProductRepository(driver),
            prices: S.createPriceRepository(driver),
            watchlist: S.createWatchlistRepository(driver),
            alerts: S.createAlertRepository(driver),
            sources: S.createSourceRepository(driver)
          };
          return state.repos;
        });
      }

      function loadWatchlist() {
        if (!state.repos) return Promise.resolve([]);
        return state.repos.watchlist.findAll().then(function (items) {
          state.watchlist = items || [];
          return state.watchlist;
        }).catch(function () { state.watchlist = []; return []; });
      }

      function loadAlerts() {
        if (!state.repos) return Promise.resolve([]);
        return state.repos.alerts.findAll().then(function (items) {
          state.alerts = items || [];
          return state.alerts;
        }).catch(function () { state.alerts = []; return []; });
      }

      function clearSearchCache() {
        var P = window.Gheymat && window.Gheymat.Perf;
        if (P && P.cacheClear) P.cacheClear();
      }

      function loadSources() {
        var S = window.Gheymat && window.Gheymat.Sources;
        if (S) state.sources = S.listSources();
        else state.sources = [];
      }
      function loadUserSources() {
        if (!state.repos || !state.repos.sources) return Promise.resolve([]);
        var repo = state.repos.sources;
        state._sourceRepo = repo;
        return repo.findAll().then(function (items) { state.userSources = items || []; return state.userSources; }).catch(function () { state.userSources = []; return []; });
      }

      var VERDICT_STYLE = {
        low: "background:#dcfce7;color:#166534",
        lowish: "background:#d1fae5;color:#065f46",
        normal: "background:var(--surface-2);color:var(--muted)",
        high: "background:#fee2e2;color:#991b1b",
        flat: "background:var(--surface-2);color:var(--muted)",
        none: "background:var(--surface-2);color:var(--muted)"
      };

      function workHoursText(amountIRR) {
        var wage = Number(state.settings && state.settings.hourlyWage);
        var irr = Number(amountIRR);
        if (!isFinite(wage) || wage <= 0 || !isFinite(irr) || irr <= 0) return "";
        var hours = (irr / 10) / wage;
        var lang = (state.settings && state.settings.language) === "en" ? "en-US" : "fa-IR";
        var text;
        try { text = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(hours); } catch (e) { text = hours.toFixed(1); }
        return "≈ " + text + " ساعت کار";
      }

      function torobProductUrl(u) {
        var s = String(u || "");
        if (/^https?:\/\//i.test(s)) return s;
        if (s.charAt(0) === "/") return "https://torob.com" + s;
        return null;
      }

      function paintVerdict(el, v) {
        el.textContent = v.label;
        el.hidden = false;
        el.style.cssText = VERDICT_STYLE[v.tone] || VERDICT_STYLE.none;
      }

      // "Is today cheap?" compares the current price with the stored history.
      function decorateVerdicts() {
        var nodes = document.querySelectorAll("[data-verdict-for]");
        if (!nodes.length) return;
        var An = window.Gheymat && window.Gheymat.Analytics;
        if (!An || typeof An.verdict !== "function") return;
        Array.prototype.forEach.call(nodes, function (el) {
          var pid = el.getAttribute("data-verdict-for");
          var cur = Number(el.getAttribute("data-current"));
          var mem = (state.analyticsHistory || {})[pid];
          var v = An.verdict(mem && mem.entries ? mem.entries : [], cur);
          if (v) { paintVerdict(el, v); return; }
          if (!state.repos || !state.repos.prices || !pid) return;
          state.repos.prices.findByProduct(pid).then(function (rows) {
            var v2 = An.verdict(rows || [], cur);
            paintVerdict(el, v2 || { label: "سابقهٔ کافی نیست", tone: "none" });
          }).catch(function () {
            paintVerdict(el, { label: "سابقهٔ کافی نیست", tone: "none" });
          });
        });
      }

      function searchResultsHtml() {
        var s = state.search;
        var html = "";
        if (s.loading) return spinner();
        if (s.error) {
          html += errorState(s.error);
          if (!(s.results && s.results.length)) return html;
        }
        if (s.results && s.results.length) {
          var pageSize = s.pageSize || 10;
          var page = s.page || 1;
          var start = (page - 1) * pageSize;
          var pageItems = s.results.slice(start, start + pageSize);
          pageItems.forEach(function (r) {
            var item = r;
            html += "<div class='card'>";
            html += "<strong>" + escapeHtml(item.name || item.productName || "محصول") + "</strong>";
            if (item.brand) html += " <span class='status-pill'>" + escapeHtml(item.brand) + "</span>";
            html += "<div style='color:var(--muted);font-size:.9rem;margin-top:4px'>";
            html += "قیمت: " + formatMoney(item.amountIRR != null ? item.amountIRR : item.amount, item.amountIRR != null ? "IRR" : (item.currency || "IRR"));
            if (item.sellerName) html += " — فروشنده: " + escapeHtml(item.sellerName);
            if (item.sourceId) html += " — منبع: " + escapeHtml(item.sourceId);
            if (item.sourceId === "mock-demo") html += " <span class='status-pill' style='background:#fef3c7;color:#92400e'>داده آزمایشی (Mock)</span>";
            html += "</div>";
            var curIRR = Number(item.amountIRR != null ? item.amountIRR : item.amount);
            html += "<div class='row' style='margin-top:6px;gap:6px'>";
            if (isFinite(curIRR) && curIRR > 0) {
              html += "<span class='status-pill' data-verdict-for='" + escapeHtml(item.productId || item.name) + "' data-current='" + curIRR + "' hidden></span>";
            }
            var wh = workHoursText(curIRR);
            if (wh) html += "<span class='status-pill'>" + escapeHtml(wh) + "</span>";
            var turl = torobProductUrl(item.url);
            if (turl) html += "<a class='status-pill' href='" + escapeHtml(turl) + "' target='_blank' rel='noopener noreferrer'>مشاهده در ترب</a>";
            html += "</div>";
            html += "<div class='row' style='margin-top:8px'>";
            html += "<button class='btn' type='button' data-action='watch' aria-label='افزودن به علاقه‌مندی‌ها' data-id='" + escapeHtml(item.productId || item.name) + "' data-name='" + escapeHtml(item.name || item.productName) + "'>افزودن به علاقه‌مندی‌ها</button>";
            html += "<button class='btn' type='button' data-action='alert' aria-label='هشدار قیمت' data-id='" + escapeHtml(item.productId || item.name) + "' data-name='" + escapeHtml(item.name || item.productName) + "'>هشدار قیمت</button>";
            html += "</div>";
            html += "</div>";
          });
          var totalPages = Math.max(1, Math.ceil((s.results.length || 0) / (s.pageSize || 10)));
          if (totalPages > 1) {
            html += "<div class='row' style='margin-top:8px;gap:6px'>";
            html += "<button class='btn' type='button' data-action='page' data-dir='-1' " + (page <= 1 ? "disabled" : "") + ">قبلی</button>";
            html += "<span class='status-pill'>صفحه " + page + " از " + totalPages + "</span>";
            html += "<button class='btn' type='button' data-action='page' data-dir='1' " + (page >= totalPages ? "disabled" : "") + ">بعدی</button>";
            html += "</div>";
          }
          if (s.stats) {
            html += "<div class='card' style='margin-top:8px'><strong>آمار</strong> <span class='status-pill'>تعداد: " + s.stats.count + "</span> <span class='status-pill'>کمینه: " + formatMoney(s.stats.min || 0, "IRR") + "</span> <span class='status-pill'>بیشینه: " + formatMoney(s.stats.max || 0, "IRR") + "</span> <span class='status-pill'>میانگین: " + formatMoney(s.stats.avg || 0, "IRR") + "</span> <span class='status-pill'>روند: " + (s.stats.trend || "-") + "</span></div>";
          }
        } else if (!s.error) {
          html += "<div class='empty'><h3>نتیجه‌ای نیست</h3><p>برای شروع، نام محصول را جستجو کنید.</p></div>";
        }
        return html;
      }

      function bindSearchResultEvents() {
        var box = $("searchResults");
        if (!box) return;
        box.querySelectorAll("[data-action='page']").forEach(function (b) {
          b.addEventListener("click", function () {
            var dir = parseInt(b.getAttribute("data-dir"), 10) || 0;
            state.search.page = (state.search.page || 1) + dir;
            if (state.search.page < 1) state.search.page = 1;
            renderSearchResults();
          });
        });
        box.querySelectorAll("[data-action='watch']").forEach(function (b) {
          b.addEventListener("click", function () { addToWatchlist(b.getAttribute("data-id"), b.getAttribute("data-name")); });
        });
        box.querySelectorAll("[data-action='alert']").forEach(function (b) {
          b.addEventListener("click", function () { createAlertPrompt(b.getAttribute("data-id")); });
        });
      }

      function renderSearchResults() {
        var el = $("searchResults");
        if (!el) return;
        el.innerHTML = searchResultsHtml();
        bindSearchResultEvents();
        decorateVerdicts();
      }

      function sourceErrorText(msg) {
        var m = String(msg || "");
        if (/Failed to fetch|NetworkError|Load failed|CORS|ERR_FAILED|Network request failed/i.test(m)) return "دسترسی مرورگر به این منبع ممکن نیست (CORS یا شبکه). آدرس باید JSON برگرداند و اجازهٔ دسترسی بدهد.";
        if (/Unexpected token|not valid JSON|JSON/i.test(m)) return "پاسخ این منبع JSON نیست. صفحهٔ HTML فروشگاه به‌عنوان منبع کار نمی‌کند.";
        if (/no url/i.test(m)) return "آدرس منبع خالی است.";
        return m || "خطا در دریافت داده از منبع.";
      }

      // ---- Views ----
      var views = {
        home: function () {
          var wCount = state.watchlist.length;
          var aCount = state.alerts.length;
          var srcCount = (state.sources || []).filter(function (s) { return s.enabled; }).length;
          return (
            "<section>" +
            "<h2>خوش آمدید</h2>" +
            "<p>قیمت‌یاب یک اپلیکیشن محلی برای مقایسه و پایش قیمت است. داده‌ها در مرورگر/WebView ذخیره می‌شوند.</p>" +
            "<div class='card'>" +
            "<strong>وضعیت</strong>" +
            "<div class='row' style='margin-top:8px'>" +
            "<span class='status-pill'>نسخه 0.9.0</span>" +
            "<span class='status-pill'>ذخیره‌سازی محلی</span>" +
            "<span class='status-pill'>بدون سرور</span>" +
            "<span class='status-pill'>علاقه‌مندی‌ها: " + wCount + "</span>" +
            "<span class='status-pill'>هشدارها: " + aCount + "</span>" +
            "<span class='status-pill'>منابع فعال: " + srcCount + "</span>" +
            "<span class='status-pill'>" + (navigator.onLine ? "آنلاین" : "آفلاین") + "</span>" +
            "</div>" +
            "</div>" +
            "<div class='card'>" +
            "<strong>راهنما</strong>" +
            "<ul>" +
            "<li>برای جستجو، به تب «جستجو» بروید.</li>" +
            "<li>محصولات را به علاقه‌مندی‌ها اضافه کنید.</li>" +
            "<li>در تب «هشدارها» هدف قیمت تعیین کنید.</li>" +
            "</ul>" +
            "</div>" +
            "</section>"
          );
        },
        search: function () {
          // The input stays outside the results container: updating results must not rebuild it.
          return "<section><h2>" + t("nav.search") + "</h2>" +
            "<div class='row' style='margin-bottom:12px'>" +
            "<input id='searchInput' type='search' placeholder='نام محصول را وارد کنید…' value='" + escapeHtml(state.search.query) + "' aria-label='جستجو' />" +
            "<button id='searchBtn' class='btn primary' type='button'>" + t("btn.search") + "</button>" +
            "</div>" +
            "<div id='searchResults'>" + searchResultsHtml() + "</div>" +
            "</section>";
        },
        watchlist: function () {
          var items = state.watchlist || [];
          if (!items.length) {
            return "<section><h2>" + t("nav.watchlist") + "</h2>" + emptyState("لیست خالی است", "محصولاتی که دنبال می‌کنید اینجا نمایش داده می‌شوند.") + "</section>";
          }
          var html = "<section><h2>" + t("nav.watchlist") + "</h2>";
          items.forEach(function (w) {
            html += "<div class='card'>";
            html += "<strong>" + escapeHtml(w.name || w.productName || "محصول") + "</strong>";
            html += "<div style='color:var(--muted);font-size:.9rem;margin-top:4px'>";
            if (w.amount != null || w.amountIRR != null) html += "آخرین قیمت: " + formatMoney(w.amountIRR != null ? w.amountIRR : w.amount, w.amountIRR != null ? "IRR" : (w.currency || "IRR"));
            if (w.sellerName) html += " — " + escapeHtml(w.sellerName);
            html += "</div>";
            html += "<canvas class='chart' data-pid='" + escapeHtml(w.productId) + "' width='300' height='120' style='margin-top:8px;width:100%;max-width:300px' role='img' aria-label='نمودار قیمت'></canvas>";
            html += "<div class='row' style='margin-top:8px'>";
            html += "<button class='btn' type='button' data-action='removeWatch' data-id='" + escapeHtml(w.id || w.productId) + "'>حذف</button>";
            html += "</div>";
            html += "</div>";
          });
          html += "</section>";
          return html;
        },
        alerts: function () {
          var items = state.alerts || [];
          if (!items.length) {
            return "<section><h2>" + t("nav.alerts") + "</h2>" + emptyState("هشداری ثبت نشده", "برای دریافت هشدار، یک محصول را به علاقه‌مندی‌ها اضافه کنید و هدف قیمت تعیین کنید.") + "</section>";
          }
          var html = "<section><h2>" + t("nav.alerts") + "</h2>";
          items.forEach(function (a) {
            html += "<div class='card'>";
            html += "<strong>" + escapeHtml(a.productId || "محصول") + "</strong>";
            html += " <span class='status-pill'>" + escapeHtml(a.type) + "</span>";
            if (a.targetPrice != null) html += " <span class='status-pill'>هدف: " + formatMoney(a.targetPrice, "IRR") + "</span>";
            if (a.triggered) html += " <span class='status-pill' style='background:var(--danger);color:#fff'>فعال شد</span>";
            html += "<div class='row' style='margin-top:8px'>";
            html += "<button class='btn' type='button' data-action='toggleAlert' data-id='" + escapeHtml(a.id) + "'>" + (a.enabled ? "غیرفعال" : "فعال") + "</button>";
            html += "<button class='btn' type='button' data-action='deleteAlert' data-id='" + escapeHtml(a.id) + "'>حذف</button>";
            html += "</div>";
            html += "</div>";
          });
          html += "</section>";
          return html;
        },
        sources: function () {
          var html = "<section><h2>منابع داده</h2>";
          html += "<div class='card'><strong>منابع پیش‌فرض</strong>";
          (state.sources || []).forEach(function (s) {
            html += "<div class='row' style='margin-top:6px;justify-content:space-between'>";
            html += "<span>" + escapeHtml(s.name) + " <span class='status-pill'>" + escapeHtml(s.status) + "</span>";
            if (s.reason) html += " <span style='color:var(--muted);font-size:.8rem'>" + escapeHtml(s.reason) + "</span>";
            html += "</span>";
            html += "<button class='btn' type='button' data-action='toggleSrc' data-id='" + escapeHtml(s.id) + "' data-kind='builtin'>" + (s.enabled ? "غیرفعال" : "فعال") + "</button>";
            html += "</div>";
          });
          html += "</div>";
          html += "<div class='card'><strong>منابع کاربر</strong>";
          html += "<p style='color:var(--muted);font-size:.85rem;margin:6px 0 0'>فقط آدرسی کار می‌کند که پاسخ JSON بدهد و مرورگر اجازهٔ دسترسی به آن را بدهد (CORS). صفحهٔ HTML فروشگاه منبع نیست.</p>";
          html += "<div class='row' style='margin-top:8px'>";
          html += "<input id='srcName' type='text' placeholder='نام منبع' />";
          html += "<input id='srcUrl' type='text' placeholder='https://...' />";
          html += "<button id='addSrcBtn' class='btn primary' type='button'>افزودن</button>";
          html += "</div>";
          html += "<div class='row' style='margin-top:8px'><button id='addTorobPreset' class='btn' type='button'>افزودن Torob (پروکسی محلی)</button></div>";
          html += "<p style='color:var(--muted);font-size:.8rem;margin:4px 0 0'>برای دادهٔ واقعی، در ترمینال اجرا کنید: node tools/gheymat-proxy.js</p>";
          html += "<div id='userSrcList' style='margin-top:8px'></div>";
          html += "</div>";
          html += "</section>";
          return html;
        },
        settings: function () {
          return (
            "<section><h2>" + t("nav.settings") + "</h2>" +
            "<div class='card'>" +
            "<label for='langSelect'>زبان</label>" +
            "<div class='row' style='margin-top:6px'>" +
            "<select id='langSelect'>" +
            "<option value='fa'>فارسی</option>" +
            "<option value='en'>English</option>" +
            "</select>" +
            "</div>" +
            "</div>" +
            "<div class='card'>" +
            "<label for='currencySelect'>پول</label>" +
            "<div class='row' style='margin-top:6px'>" +
            "<select id='currencySelect'>" +
            "<option value='IRR'>ریال</option>" +
            "<option value='IRT'>تومان</option>" +
            "</select>" +
            "</div>" +
            "</div>" +
            "<div class='card'>" +
            "<label for='wageInput'>دستمزد ساعتی (تومان)</label>" +
            "<div class='row' style='margin-top:6px'>" +
            "<input id='wageInput' type='number' min='0' step='10000' placeholder='مثلاً ۱۵۰۰۰۰' value='" + escapeHtml(state.settings.hourlyWage != null ? state.settings.hourlyWage : "") + "' />" +
            "<button id='saveWageBtn' class='btn' type='button'>ذخیره</button>" +
            "</div>" +
            "<p style='color:var(--muted);font-size:.8rem;margin:4px 0 0'>کنار هر قیمت، معادل ساعت کار نشان داده می‌شود.</p>" +
            "</div>" +
            "<div class='card'>" +
            "<button id='exportBtn' class='btn' type='button'>خروجی داده‌ها (JSON)</button> " +
            "<button id='clearDataBtn' class='btn' type='button'>پاک‌سازی داده‌های محلی</button>" +
            "</div>" +
            "</section>"
          );
        }
      };

      function render() {
        var view = $("view");
        var fn = views[state.route] || views.home;
        try {
          view.innerHTML = fn();
        } catch (e) {
          view.innerHTML = "<div class='empty' role='alert'><h3>خطا</h3><p>" + escapeHtml(e && e.message ? e.message : "مشکلی رخ داد.") + "</p></div>";
        }
        document.querySelectorAll("#tabs button").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-route") === state.route);
        });
        try { bindViewEvents(); } catch (e) { var SecBV = window.Gheymat && window.Gheymat.Security; if (SecBV && SecBV.safeLog) SecBV.safeLog("bindViewEvents error", e); else if (typeof console !== "undefined") console.error(e); }
      }

      function bindViewEvents() {
        if (state.route === ROUTES.SEARCH) {
          var btn = $("searchBtn");
          if (btn) btn.addEventListener("click", doSearch);
          var input = $("searchInput");
          if (input) {
            input.addEventListener("keydown", function (e) { if (e.key === "Enter") doSearch(); });
            var Pd = window.Gheymat && window.Gheymat.Perf;
            var debounced = (Pd && Pd.debounce) ? Pd.debounce(doSearch, 400) : doSearch;
            input.addEventListener("input", debounced);
            if (document.activeElement !== input) input.focus();
          }
          bindSearchResultEvents();
        }
        if (state.route === ROUTES.WATCHLIST) {
          document.querySelectorAll("[data-action='removeWatch']").forEach(function (b) {
            b.addEventListener("click", function () {
              var id = b.getAttribute("data-id");
              removeWatchlist(id);
            });
          });
          var charts = Array.prototype.slice.call(document.querySelectorAll("canvas.chart"));
          var Pz = window.Gheymat && window.Gheymat.Perf;
          var runner = (Pz && Pz.lazyLoad) ? function (els, cb) { Pz.lazyLoad(els, cb); } : function (els, cb) { els.forEach(cb); };
          runner(charts, function (c) {
            var pid = c.getAttribute("data-pid");
            if (state.repos && state.repos.prices) {
              state.repos.prices.findByProduct(pid).then(function (prices) {
                drawChart(c, prices || []);
              }).catch(function () { drawChart(c, []); });
            } else {
              drawChart(c, []);
            }
          });
        }
        if (state.route === ROUTES.ALERTS) {
          document.querySelectorAll("[data-action='toggleAlert']").forEach(function (b) {
            b.addEventListener("click", function () {
              var id = b.getAttribute("data-id");
              toggleAlert(id);
            });
          });
          document.querySelectorAll("[data-action='deleteAlert']").forEach(function (b) {
            b.addEventListener("click", function () {
              var id = b.getAttribute("data-id");
              deleteAlert(id);
            });
          });
        }
        if (state.route === "sources") {
          document.querySelectorAll("[data-action='toggleSrc']").forEach(function (b) {
            b.addEventListener("click", function () {
              var id = b.getAttribute("data-id");
              toggleBuiltinSource(id);
            });
          });
          var listEl = $("userSrcList");
          if (listEl) {
            var html = "";
            (state.userSources || []).forEach(function (s) {
              html += "<div class='row' style='margin-top:6px;justify-content:space-between'><span>" + escapeHtml(s.name) + " — " + escapeHtml(s.url) + "</span><span><button class='btn' type='button' data-action='toggleUserSrc' data-id='" + escapeHtml(s.id) + "'>" + (s.enabled === false ? "فعال" : "غیرفعال") + "</button> <button class='btn' type='button' data-action='delSrc' data-id='" + escapeHtml(s.id) + "'>حذف</button></span></div>";
            });
            if (!html) html = "<p style='color:var(--muted);font-size:.9rem'>منبعی اضافه نشده.</p>";
            listEl.innerHTML = html;
            listEl.querySelectorAll("[data-action='delSrc']").forEach(function (b) {
              b.addEventListener("click", function () {
                var id = b.getAttribute("data-id");
                deleteUserSource(id);
              });
            });
            listEl.querySelectorAll("[data-action='toggleUserSrc']").forEach(function (b) {
              b.addEventListener("click", function () {
                var id = b.getAttribute("data-id");
                toggleUserSource(id);
              });
            });
          }
          var addBtn = $("addSrcBtn");
          if (addBtn) addBtn.addEventListener("click", addUserSource);
          var presetBtn = $("addTorobPreset");
          if (presetBtn) presetBtn.addEventListener("click", addTorobPresetSource);
        }
        if (state.route === ROUTES.SETTINGS) {
          var lang = $("langSelect");
          if (lang) { lang.value = state.settings.language; lang.addEventListener("change", function () { state.settings.language = lang.value; saveSettings(); applyLanguage(); }); }
          var cur = $("currencySelect");
          if (cur) { cur.value = state.settings.currency; cur.addEventListener("change", function () { state.settings.currency = cur.value; saveSettings(); }); }
          var saveWage = $("saveWageBtn");
          if (saveWage) saveWage.addEventListener("click", function () {
            var wageEl = $("wageInput");
            var v = Number(wageEl && wageEl.value);
            state.settings.hourlyWage = (isFinite(v) && v > 0) ? Math.round(v) : 0;
            saveSettings();
            render();
            showToast(state.settings.hourlyWage > 0 ? "دستمزد ذخیره شد." : "نمایش ساعت کار خاموش شد.");
          });
          var exportBtn = $("exportBtn");
          if (exportBtn) exportBtn.addEventListener("click", exportData);
          var clear = $("clearDataBtn");
          if (clear) clear.addEventListener("click", clearData);
        }
      }

      function persistAndEvaluate(items) {
        items = items || [];
        items.forEach(function (it) {
          if (!it.productId) it.productId = "p_" + String(it.name || it.productName || "product").toLowerCase().replace(/\s+/g, "_").slice(0, 40);
          if (!it.sellerId) it.sellerId = "s_" + String(it.sellerName || "seller").toLowerCase().replace(/\s+/g, "_").slice(0, 40);
          if (it.amountIRR == null) {
            var C = window.Gheymat && window.Gheymat.Collector;
            var nc = (C && C.normalizeCurrency) ? C.normalizeCurrency(it.amount, it.currency) : { amountIRR: it.amount };
            it.amountIRR = nc.amountIRR;
          }
        });
        if (state.repos) {
          var saveFn = function (it) {
            try {
              var D = window.Gheymat.Domain;
              var prod = new D.Product({ id: it.productId, name: it.name || it.productName || "محصول", brand: it.brand || null });
              state.repos.products.save(prod).catch(function () {});
            } catch (e) {}
            try {
              var D2 = window.Gheymat.Domain;
              var price = new D2.Price({ productId: it.productId, sellerId: it.sellerId, amount: it.amount, currency: it.currency || "IRR", amountIRR: it.amountIRR, sourceId: it.sourceId, observedAt: it.observedAt });
              state.repos.prices.save(price).catch(function () {});
            } catch (e) {}
          };
          var Pz2 = window.Gheymat && window.Gheymat.Perf;
          if (Pz2 && Pz2.chunkedRun) {
            Pz2.chunkedRun(items, saveFn, 5, function () {});
          } else {
            items.forEach(saveFn);
          }
        }
        var An = window.Gheymat && window.Gheymat.Analytics;
        if (An) {
          state.analyticsHistory = state.analyticsHistory || {};
          items.forEach(function (it) {
            var key = it.productId || it.name;
            if (!key) return;
            state.analyticsHistory[key] = An.record(state.analyticsHistory[key], { amount: it.amount, amountIRR: it.amountIRR, observedAt: it.observedAt, sellerName: it.sellerName });
            try { An.chartData(state.analyticsHistory[key].entries || []); } catch (e) {}
          });
        }
        try { evaluateWith(items); } catch (e) {}
        if (state.repos && state.watchlist && state.watchlist.length) {
          state.watchlist.forEach(function (w) {
            var match = null;
            items.forEach(function (it) { if (!match && (it.productId === w.productId || it.name === w.name)) match = it; });
            if (match) {
              w.amount = match.amount;
              w.amountIRR = match.amountIRR;
              w.currency = match.currency;
              w.sellerName = match.sellerName;
              w.sellerId = match.sellerId;
              w.sourceId = match.sourceId;
              try { state.repos.watchlist.save(w).catch(function () {}); } catch (e) {}
            }
          });
        }
      }

      function doSearch() {
        var input = $("searchInput");
        var raw = input ? input.value : "";
        var Sec = window.Gheymat && window.Gheymat.Security;
        var q = Sec ? Sec.sanitizeText(raw, 200).trim() : String(raw).trim();
        state.search.query = q;
        var token = ++searchToken;
        if (!q) {
          state.search.results = [];
          state.search.stats = null;
          state.search.error = "لطفاً نام محصول را وارد کنید.";
          renderSearchResults();
          return;
        }
        state.search.loading = true;
        state.search.error = null;
        state.search.stats = null;
        renderSearchResults();
        var P = window.Gheymat && window.Gheymat.Perf;
        var cached = P ? P.cacheGet("search:" + q) : undefined;
        if (cached) {
          if (token !== searchToken) return;
          state.search.results = cached;
          state.search.page = 1;
          state.search.loading = false;
          var A0 = window.Gheymat && window.Gheymat.Analytics;
          if (A0) {
            var st0 = A0.stats(cached.map(function (x) { return { amount: x.amountIRR != null ? x.amountIRR : x.amount }; }));
            st0.trend = A0.trend(cached.map(function (x) { return { amount: x.amountIRR != null ? x.amountIRR : x.amount }; }));
            state.search.stats = st0;
          }
          try { persistAndEvaluate(cached); } catch (e) {}
          renderSearchResults();
          return;
        }
        var S = window.Gheymat && window.Gheymat.Sources;
        var C = window.Gheymat && window.Gheymat.Collector;
        var adapters = S ? S.buildAllAdapters(state.userSources) : [];
        var pipeline = C ? new C.CollectionPipeline(adapters) : null;
        var run = pipeline ? pipeline.run(q) : Promise.resolve({ items: [] });
        run.then(function (out) {
          if (token !== searchToken) return;
          var items = (out && out.items) ? out.items : [];
          var M = window.Gheymat && window.Gheymat.Matching;
          if (M) items = M.dedupePrices(items);
          state.search.results = items;
          state.search.page = 1;
          var A = window.Gheymat && window.Gheymat.Analytics;
          if (A) {
            var st = A.stats(items.map(function (x) { return { amount: x.amountIRR != null ? x.amountIRR : x.amount }; }));
            st.trend = A.trend(items.map(function (x) { return { amount: x.amountIRR != null ? x.amountIRR : x.amount }; }));
            state.search.stats = st;
          }
          var errs = [];
          if (out && out.results) (out.results || []).forEach(function (r) {
            if (r && r.error) errs.push((r.adapterId || "source") + ": " + sourceErrorText(r.error));
          });
          if (!items.length) state.search.error = errs.length ? errs.join(" ; ") : "هیچ منبعی داده برنگرداند. در تب «منابع»، منبع را بررسی کنید.";
          else state.search.error = null;
          if (P) P.cacheSet("search:" + q, items, 60000);
          try { persistAndEvaluate(items); } catch (e) {}
          state.search.loading = false;
          renderSearchResults();
        }).catch(function (e) {
          if (token !== searchToken) return;
          state.search.loading = false;
          state.search.error = sourceErrorText((e && e.message) ? e.message : "خطا در جستجو.");
          showToast(state.search.error);
          renderSearchResults();
        });
      }

      function addToWatchlist(id, name) {
        if (!id) return;
        if ((state.watchlist || []).some(function (w) { return w.productId === id; })) {
          showToast("این محصول قبلاً در علاقه‌مندی‌ها هست.");
          return;
        }
        var srcItem = null;
        (state.search.results || []).forEach(function (r) { if (!srcItem && ((r.productId || r.name) === id || r.name === name)) srcItem = r; });
        var item = { id: "w_" + Date.now().toString(36) + Math.random().toString(36).slice(2), productId: id, name: name, addedAt: new Date().toISOString() };
        if (srcItem) {
          item.amount = srcItem.amount;
          item.amountIRR = srcItem.amountIRR;
          item.currency = srcItem.currency;
          item.sellerName = srcItem.sellerName;
          item.sellerId = srcItem.sellerId;
          item.sourceId = srcItem.sourceId;
        }
        if (state.repos) {
          state.repos.watchlist.save(item).then(function () { return loadWatchlist(); }).then(function () { render(); });
        } else {
          if (!state.watchlist.some(function (w) { return w.productId === id; })) state.watchlist.push(item);
          render();
        }
      }

      function addTorobPresetSource() {
        var url = "http://127.0.0.1:8787/search";
        if ((state.userSources || []).some(function (s) { return s.url === url; })) { showToast("منبع Torob از قبل اضافه شده است."); return; }
        var src = { id: null, name: "Torob (پروکسی محلی)", url: url, enabled: true };
        clearSearchCache();
        if (state._sourceRepo) {
          state._sourceRepo.save(src).then(function (s) { state.userSources.push(s); render(); }).catch(function (e) { showToast("خطا: " + (e && e.message)); });
        } else {
          src.id = "src_" + Math.random().toString(36).slice(2);
          state.userSources.push(src);
          render();
        }
      }

      function addUserSource() {
        var nameEl = $("srcName");
        var urlEl = $("srcUrl");
        var name = nameEl ? nameEl.value.trim() : "";
        var url = urlEl ? urlEl.value.trim() : "";
        var Sec = window.Gheymat && window.Gheymat.Security;
        if (Sec) {
          var v1 = Sec.validateInput(name, { required: true, minLength: 2, maxLength: 80 });
          var v2 = Sec.validateInput(url, { required: true, type: "url" });
          if (!v1.ok) { showToast("نام نامعتبر."); return; }
          if (!v2.ok) { showToast("آدرس نامعتبر."); return; }
        } else {
          if (!name || !url) { showToast("نام و آدرس را وارد کنید."); return; }
        }
        if (Sec && !Sec.isValidUrl(url)) { showToast("آدرس نامعتبر."); return; }
        var src = { id: null, name: name, url: url, enabled: true };
        clearSearchCache();
        if (state._sourceRepo) {
          state._sourceRepo.save(src).then(function (s) {
            state.userSources.push(s);
            render();
          }).catch(function (e) { showToast("خطا: " + (e && e.message)); });
        } else {
          src.id = "src_" + Math.random().toString(36).slice(2);
          state.userSources.push(src);
          render();
        }
      }
      function deleteUserSource(id) {
        clearSearchCache();
        if (state._sourceRepo) {
          state._sourceRepo.delete(id).then(function () {
            state.userSources = state.userSources.filter(function (s) { return s.id !== id; });
            render();
          });
        } else {
          state.userSources = state.userSources.filter(function (s) { return s.id !== id; });
          render();
        }
      }
      function toggleBuiltinSource(id) {
        var S = window.Gheymat && window.Gheymat.Sources;
        var changed = false;
        if (S && typeof S.toggleSource === "function") changed = S.toggleSource(id);
        if (!changed) { showToast("این منبع پشتیبانی نمی‌شود و قابل فعال‌سازی نیست."); return; }
        clearSearchCache();
        loadSources();
        render();
      }
      function toggleUserSource(id) {
        var u = (state.userSources || []).find(function (s) { return s.id === id; });
        if (!u) return;
        u.enabled = (u.enabled === false) ? true : false;
        clearSearchCache();
        if (state._sourceRepo) {
          state._sourceRepo.save(u).then(function () { render(); }).catch(function () { render(); });
        } else {
          render();
        }
      }

      function removeWatchlist(id) {
        if (!id) return;
        if (state.repos) {
          // The button carries the record id; older rows fall back to productId.
          var target = (state.watchlist || []).find(function (w) { return w.id === id || w.productId === id; });
          var key = (target && target.id) ? target.id : id;
          state.repos.watchlist.delete(key)
            .then(function () { return loadWatchlist(); })
            .catch(function () { return loadWatchlist(); })
            .then(function () { render(); });
        } else {
          state.watchlist = state.watchlist.filter(function (w) { return w.id !== id && w.productId !== id; });
          render();
        }
      }

      function promptText(message) {
        return new Promise(function (resolve) {
          var overlay = document.createElement("div");
          overlay.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;z-index:9999;";
          var box = document.createElement("div");
          box.style.cssText = "background:#fff;padding:16px;border-radius:8px;min-width:260px;";
          var label = document.createElement("div");
          label.textContent = message;
          label.style.marginBottom = "8px";
          var input = document.createElement("input");
          input.type = "number";
          input.style.cssText = "width:100%;padding:6px;margin-bottom:8px;";
          var btns = document.createElement("div");
          btns.style.cssText = "display:flex;gap:8px;justify-content:flex-end;";
          var ok = document.createElement("button");
          ok.textContent = "تأیید";
          ok.className = "btn";
          var cancel = document.createElement("button");
          cancel.textContent = "لغو";
          cancel.className = "btn";
          btns.appendChild(cancel);
          btns.appendChild(ok);
          box.appendChild(label);
          box.appendChild(input);
          box.appendChild(btns);
          overlay.appendChild(box);
          document.body.appendChild(overlay);
          input.focus();
          function cleanup(val) { document.body.removeChild(overlay); resolve(val); }
          ok.addEventListener("click", function () { cleanup(input.value); });
          cancel.addEventListener("click", function () { cleanup(null); });
          input.addEventListener("keydown", function (e) { if (e.key === "Enter") cleanup(input.value); if (e.key === "Escape") cleanup(null); });
        });
      }

      function createAlertPrompt(id) {
        promptText("هدف قیمت (ریال)؟").then(function (target) {
          if (target === null) return;
          var num = Number(target);
          if (!isFinite(num) || num <= 0) { showToast("عدد نامعتبر. هدف قیمت باید بزرگ‌تر از صفر باشد."); return; }
          var A = window.Gheymat && window.Gheymat.Alerts;
          if (A && A.requestPermission) { try { A.requestPermission().catch(function () {}); } catch (e) {} }
          var alertObj = A ? A.createAlert({ productId: id, type: "target", targetPrice: num }) : { id: "a", productId: id, type: "target", targetPrice: num, enabled: true, triggered: false };
          if (state.repos) {
            state.repos.alerts.save(alertObj).then(function () { return loadAlerts(); }).then(function () { render(); });
          } else {
            state.alerts.push(alertObj);
            render();
          }
        });
      }

      function toggleAlert(id) {
        var a = state.alerts.find(function (x) { return x.id === id; });
        if (!a) return;
        a.enabled = !a.enabled;
        if (a.enabled) { a.triggered = false; a.lastTriggeredAt = null; }
        if (state.repos) {
          state.repos.alerts.save(a).then(function () { return loadAlerts(); }).then(function () { render(); });
        } else {
          render();
        }
      }

      function deleteAlert(id) {
        if (state.repos) {
          state.repos.alerts.delete(id).then(function () { return loadAlerts(); }).then(function () { render(); });
        } else {
          state.alerts = state.alerts.filter(function (x) { return x.id !== id; });
          render();
        }
      }

      function exportData() {
        if (window.Gheymat && window.Gheymat.Storage && window.Gheymat.Storage.downloadExport && state.db) {
          window.Gheymat.Storage.downloadExport(state.db);
        } else {
          var data = { settings: state.settings, watchlist: state.watchlist, alerts: state.alerts, exportedAt: new Date().toISOString() };
          var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
          downloadBlob(blob, "gheymat-export.json");
        }
      }

      function downloadBlob(blob, name) {
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url; a.download = name;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }

      function clearData() {
        if (!confirm("همه داده‌های محلی پاک شوند؟")) return;
        var done = function () {
          state.watchlist = []; state.alerts = []; state.userSources = [];
          state.search = { query: "", results: [], loading: false, error: null, page: 1, pageSize: 10, stats: null };
          loadSources();
          var P = window.Gheymat && window.Gheymat.Perf;
          if (P && P.cacheClear) P.cacheClear();
          render();
        };
        if (state.repos && window.Gheymat && window.Gheymat.Storage && window.Gheymat.Storage.clearAll) {
          Promise.resolve(window.Gheymat.Storage.clearAll(state.db)).then(function () { return loadUserSources(); }).then(done).catch(done);
        } else {
          done();
        }
      }

      function setRoute(route) {
        if (!views[route]) route = ROUTES.HOME;
        state.route = route;
        if (location.hash !== "#" + route) location.hash = "#" + route;
        render();
        try { var v = $("view"); if (v) v.focus(); } catch (e) {}
        if (route === "alerts") evaluateAlertsCurrent();
      }

      function onHashChange() {
        var r = (location.hash || "#home").replace(/^#/, "");
        setRoute(r);
      }

      function init() {
        
        loadSettings();
        applyTheme();
        applyLanguage();
        loadSources();
        initStorage().then(function () {
          return Promise.all([loadWatchlist(), loadAlerts(), loadUserSources()]);
        }).then(function () {
          var toggle = $("themeToggle");
          if (toggle) toggle.addEventListener("click", toggleTheme);
          document.querySelectorAll("#tabs button").forEach(function (b) {
            b.addEventListener("click", function () { setRoute(b.getAttribute("data-route")); });
          });
          window.addEventListener("hashchange", onHashChange);
          window.addEventListener("online", render);
          window.addEventListener("offline", render);
          try { if (window.__gheymat_storage_fallback) showToast("ذخیره‌سازی محلی در دسترس نیست؛ داده‌ها موقتی‌اند."); } catch (e) {}
          try { setInterval(function () { evaluateAlertsCurrent(); }, 60000); } catch (e) {}
          onHashChange();
        }).catch(function () {
          var toggle = $("themeToggle");
          if (toggle) toggle.addEventListener("click", toggleTheme);
          document.querySelectorAll("#tabs button").forEach(function (b) {
            b.addEventListener("click", function () { setRoute(b.getAttribute("data-route")); });
          });
          window.addEventListener("hashchange", onHashChange);
          window.addEventListener("online", render);
          window.addEventListener("offline", render);
          try { if (window.__gheymat_storage_fallback) showToast("ذخیره‌سازی محلی در دسترس نیست؛ داده‌ها موقتی‌اند."); } catch (e) {}
          try { setInterval(function () { evaluateAlertsCurrent(); }, 60000); } catch (e) {}
          onHashChange();
        });
      }

      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
      } else {
        init();
      }
    })();
