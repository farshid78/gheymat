# Gheymat — Progress, Checklist, and Graph

## Current Stage
**Stage 13 — Documentation and Deployment (COMPLETE)**

All 13 stages are implemented. 63 tests pass. Last commit: `953763e`.

---

## Checklist

### Stage 1 — Foundation
- [x] Single-file HTML source of truth (`index.html`)
- [x] RTL/Persian, dark/light theme
- [x] Hash routing
- [x] Android WebView shell (in ZIP)
- [x] GitHub Actions CI (extract ZIP → build APK)
- [x] APK artifact produced

### Stage 2 — Domain Models
- [x] Product, Seller, Price, PriceHistory, SearchQuery, WatchlistItem, PriceAlert, ProductIdentity
- [x] Repository interfaces
- [x] Validation + serialization + error classes
- [x] 6 tests

### Stage 3 — Storage
- [x] IndexedDB wrapper + in-memory fallback
- [x] Repository factories (product, price, watchlist, alert, source)
- [x] Export/download
- [x] 5 tests

### Stage 4 — Collection System
- [x] SourceAdapter base + MockAdapter
- [x] Fetch with timeout + retry
- [x] Currency normalization, name normalization, brand extraction
- [x] Data quality rules
- [x] CollectionPipeline
- [x] Product matching (basic)
- [x] 7 tests

### Stage 5 — Data Sources
- [x] UnsupportedAdapter (explicit, disabled)
- [x] GenericJsonAdapter (experimental)
- [x] Source registry (mock, digikala, torob, emalls)
- [x] 5 tests

### Stage 6 — Matching Engine
- [x] Levenshtein + similarity
- [x] Seller normalization
- [x] Brand/model extraction
- [x] Canonical key + match score
- [x] Group matches + dedup prices
- [x] 7 tests

### Stage 7 — Analytics
- [x] Stats (min/max/avg/sum)
- [x] Volatility (std dev)
- [x] Trend detection
- [x] Price drop detection
- [x] Chart data
- [x] Record + filter by days
- [x] 7 tests

### Stage 8 — Alerts
- [x] createAlert (target/below/above/drop_percent)
- [x] evaluate / evaluateAll
- [x] Watchlist (add/remove/list/has)
- [x] Notification queue + requestPermission
- [x] 6 tests

### Stage 9 — UI/UX
- [x] App shell (header, tabs, main, footer)
- [x] Views: home, search, watchlist, alerts, sources, settings
- [x] Dark/light theme toggle
- [x] RTL + Persian typography
- [x] Responsive layout
- [x] Empty/loading/error states
- [x] Chart canvas in watchlist
- [x] Error boundary in render
- [x] Offline indicator
- [x] i18n (dir/lang switch)

### Stage 10 — Performance
- [x] In-memory cache with TTL
- [x] Debounce / throttle
- [x] Lazy loading (IntersectionObserver)
- [x] Chunked background runner
- [x] trimArray / memoize
- [x] Search result caching
- [x] 7 tests

### Stage 11 — Security
- [x] escapeHtml / sanitizeText
- [x] isValidUrl
- [x] redact / safeLog
- [x] validateInput
- [x] secureStore / secureLoad / secureRemove
- [x] CSP (connect-src *)
- [x] 6 tests

### Stage 12 — QA
- [x] Integration test (full pipeline)
- [x] Edge-case tests (null, empty, large)
- [x] 7 tests

### Stage 13 — Docs & Deploy
- [x] README.md
- [x] PROJECT_PROGRESS.md
- [x] CI workflow (APK artifact)
- [x] All tests pass (63/63)

---

## Pipeline Graph

```
User Query
    │
    ▼
[Search UI] ──► [Sanitize (Security)]
    │
    ▼
[Cache Check (Perf)] ──► (hit) ──► Render Results
    │ (miss)
    ▼
[Source Registry] ──► [MockAdapter] + [UnsupportedAdapter] + [User Sources]
    │
    ▼
[CollectionPipeline.run()]
    │
    ▼
[SourceAdapter.collect()] ──► fetchRaw → parse → normalize → qualityCheck
    │
    ▼
[Matching.dedupePrices()]
    │
    ▼
[Cache Set] ──► [Render Results]
    │
    ▼
[Watchlist] ──► [Storage.save] ──► [IndexedDB / InMemory]
    │
    ▼
[Alerts.evaluateAll()] ──► [notify()]
    │
    ▼
[Analytics] ──► stats / trend / chartData
    │
    ▼
[UI Render] ──► [drawChart (canvas)]
```

---

## Data Flow Graph

```
index.html (single source of truth)
    │
    ├──► gheymat-domain     (models + validation)
    ├──► gheymat-storage    (IndexedDB + repos)
    ├──► gheymat-collector  (pipeline + adapters)
    ├──► gheymat-sources    (source registry)
    ├──► gheymat-matching   (fuzzy match + dedup)
    ├──► gheymat-analytics  (stats + trend + chart)
    ├──► gheymat-alerts     (alerts + watchlist + notify)
    ├──► gheymat-perf       (cache + debounce + lazy)
    ├──► gheymat-security   (sanitize + validate + redact)
    └──► inline UI script   (views + routing + events)
              │
              ▼
         Browser / WebView
              │
              ▼
         Gheymat-Stage1.zip ──► GitHub Actions ──► APK
```

---

## Remaining / Incomplete

| Item | Status | Notes |
|---|---|---|
| Real price sources | Not done | All unsupported; user can add URLs but CORS/endpoint unverified |
| Full i18n (English) | Partial | Only dir/lang switch, no string translation |
| Release APK signing | Not done | Only debug build |
| Chart library | Partial | Canvas line chart, no advanced charts |
| UI tests (Playwright) | Not done | Only unit/integration via node |
| IndexedDB clear in clearData | Done | Uses Storage.clearAll |
| perf/security helpers in UI | Partial | Used sanitizeText + cache; others defined but unused |

---

## File Map

```
C:\Users\Farshid\Desktop\gheymat\
├── index.html              (83 KB, single source of truth)
├── Gheymat-Stage1.zip      (CI artifact)
├── README.md
├── PROGRESS_CHECKLIST.md   (this file)
├── blob/main/PROJECT_PROGRESS.md
├── tests/
│   ├── domain.test.js
│   ├── storage.test.js
│   ├── collector.test.js
│   ├── sources.test.js
│   ├── matching.test.js
│   ├── analytics.test.js
│   ├── alerts.test.js
│   ├── perf.test.js
│   ├── security.test.js
│   └── integration.test.js
└── .github/workflows/android-ci.yml
```