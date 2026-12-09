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

## Tests

```bash
node --test tests/*.test.js
```

## Build APK

Push to `main`; GitHub Actions extracts the ZIP, runs the web tests, regenerates the Gradle wrapper, runs Android unit tests and lint, builds the debug APK, and uploads `Gheymat-Debug-APK` and `Gheymat-HTML`.

## Current status

- Price sources: only the labelled demo source (`mock-demo`) is active. Digikala, Torob and Emalls are `unsupported` (no verified public API).
- Alerts are evaluated while the app is open. There is no background push service.
- Android build and runtime are not verified in this workspace.
- Version 0.9.0. No release signing is configured; CI produces a debug APK only.
