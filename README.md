# قیمت‌یاب (Gheymat)

A local-first price comparison and monitoring app. The web app is the product core; the Android app is a thin WebView shell.

## Structure

- `index.html` — app shell, styles and markup. It loads the modules below.
- `ui.js` — routing, views, events and browser-side orchestration.
- `gheymat-domain.js`, `gheymat-storage.js`, `gheymat-collector.js`, `gheymat-sources.js`, `gheymat-matching.js`, `gheymat-analytics.js`, `gheymat-alerts.js`, `gheymat-perf.js`, `gheymat-security.js` — domain, IndexedDB storage, source adapters, matching, analytics, alerts, performance and security helpers.
- `tests/*.test.js` — Node tests (`node --test`).
- `Gheymat-Stage1.zip` — Android Gradle project consumed by CI. Its `app/src/main/assets` copies must match the files above.
- `.github/workflows/android-ci.yml` — CI: checks, tests, Gradle build, APK and HTML artifacts.
- `AUDIT_REPORT.md` — current audit, fixes, capability matrix and limits.

## Run locally

Open `index.html` in a browser, or serve the folder over HTTP for persistent IndexedDB:

```bash
node -e "const h=require('http'),f=require('fs');h.createServer((q,s)=>f.readFile('.'+(q.url==='/'?'/index.html':q.url),(e,b)=>{if(e){s.writeHead(404);return s.end()}s.end(b)})).listen(5173,'127.0.0.1')"
```

Then open `http://127.0.0.1:5173/index.html`. With `file://`, some browsers block IndexedDB and the app falls back to memory storage (it shows a warning).

## Real data (local proxy)

Browsers block cross-origin reads (CORS), so a page cannot call price APIs directly. For real search results, run the small local proxy:

```bash
node tools/gheymat-proxy.js
```

It listens on `http://127.0.0.1:8787/search?q=...` and returns Torob search rows (product name, shop price in Toman, seller) with CORS enabled. In the app, open «منابع» and click «افزودن Torob (پروکسی محلی)», then disable the mock source. The proxy keeps its own app open; it does not bypass any login, and it only reads Torob's public search endpoint. It does not work in the APK: on a phone, `127.0.0.1` is the phone itself, not your PC.

## Search insights

Each result card shows a price verdict against the stored history of the last 30 days: «کمینهٔ ۳۰ روز»، «نزدیک کمینه»، «معمولی» or «گران‌تر از معمول». With fewer than three samples it says «سابقهٔ کافی نیست» instead of guessing. The card also shows the hourly-wage equivalent (set it in settings) and a link to the product page on Torob. The ideas come from the public feature list of the Prizo extension; no Prizo code is used.

## Tests

```bash
node --test tests/*.test.js
```

## Build APK

Push to `main`; GitHub Actions extracts the ZIP, runs the web tests, regenerates the Gradle wrapper, runs Android unit tests and lint, builds the debug APK, and uploads `Gheymat-Debug-APK` and `Gheymat-HTML`.

## Current status

- Price sources: the labelled demo source (`mock-demo`) is active by default. Real prices arrive through the local Torob proxy (`tools/gheymat-proxy.js`). Digikala's own API blocks non-browser clients and sends no CORS header, so it cannot be read from this page directly.
- Alerts are evaluated while the app is open. There is no background push service.
- Android build and runtime are not verified in this workspace.
- Version 0.9.0. No release signing is configured; CI produces a debug APK only.
