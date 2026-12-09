# قیمت‌یاب (Gheymat)

A local-first price comparison and monitoring app. All product logic lives in a single HTML file (`index.html`); the Android app is a thin WebView shell. The APK is built by GitHub Actions from the `Gheymat-Stage1.zip` artifact in the repo root.

## Structure

- `index.html` — source of truth (domain, storage, collector, sources, matching, analytics, alerts, UI, perf, security).
- `tests/*.test.js` — Node-based unit/integration tests (run with `node --test`).
- `Gheymat-Stage1.zip` — Gradle project consumed by CI.
- `.github/workflows/android-ci.yml` — CI workflow.
- `blob/main/PROJECT_PROGRESS.md` — stage status.

## Run tests

```bash
node --test 'tests/*.test.js'
```

## Build APK

Push to `main`; GitHub Actions extracts the ZIP and builds the debug APK. Artifact: `Gheymat-Debug-APK`.

## Stages

All 13 stages complete: domain models, storage, collection, sources, matching, analytics, alerts, UI/UX, performance, security, QA, documentation & deployment.