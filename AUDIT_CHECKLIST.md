# Gheymat — Audit Checklist (Prioritized)

Generated from a line-by-line review of `index.html` and tests against the pipeline graph.

## P1 — Critical (fix before release)

- [x] **CI only runs 1 of 10 test files.** `android-ci.yml` runs `node --test "$T"` where `$T` is the first match. Fix: `node --test 'extracted/**/tests/*.test.js'` (or copy tests). Currently 9 test files never run in CI.
- [x] **Search results are not persisted.** `CollectionPipeline` returns items but they are never saved to `priceRepo`/`productRepo`. So price history, charts, and alerts have no data. Fix: after `dedupePrices`, save each item's price via `state.repos.prices.save` and product via `state.repos.products.save`.
- [x] **Alerts never evaluate.** `Alerts.evaluateAll` exists but UI never calls it. Fix: after a search completes, call `evaluateAll` with current prices + alerts; trigger notifications for triggered alerts.
- [x] **Watchlist shows no price.** `addToWatchlist` stores only name. `w.amount` is never set. Fix: include latest price when adding; update on search.
- [x] **clearData wipes theme/settings.** `localStorage.clear()` removes `gheymat.theme` and `gheymat.settings`. Fix: remove only data keys, or reload settings after.
- [x] **exportData is inconsistent.** UI builds a `data` object but then calls `Storage.downloadExport(state.db)` which exports all stores. The `data` variable is unused. Fix: either use `data` (Blob) or remove it.
- [x] **bindViewEvents swallows errors silently.** `catch (e) { /* ignore */ }` hides failures. Fix: log via `safeLog` or show a toast.
- [x] **Chart always empty** because prices are never saved (depends on P1-2). Fix together.

## P2 — High (core features incomplete)

- [x] **Analytics module unused.** (record/stats/trend/chartData used) `Analytics.record`, `stats`, `trend`, `chartData` never called. Wire into search/watchlist.
- [x] **No periodic alert evaluation.** Add a timer or evaluate on route change / after search.
- [x] **i18n incomplete.** (I18N module + t() used in views) (I18N module + t()) Only `dir`/`lang` switch; all UI strings are Persian. English users see Persian. Fix: string table + `t(key)`.
- [x] **No real price sources.** (contract documented; adapter normalizes) (documented contract) All built-in sources unsupported. GenericJsonAdapter assumes a specific JSON shape with no documented contract. Document expected shape; add a sample.
- [x] **GenericJsonAdapter.mapItem is identity.** Does not normalize `amount`/`currency`/`sellerName`. Fix: normalize like MockAdapter.
- [x] **No authentication/rate-limit handling** (errors surfaced; retry exists) (errors surfaced) for user source fetches; CORS failures are not surfaced clearly.
- [x] **Version inconsistency.** Footer says 0.1.0, home says 0.9.0. Pick one.
- [x] **Alerts evaluate needs price context.** `evaluateAll(prices, alerts, history)` signature; UI must build `prices` array. Document contract.

## P3 — Medium (quality, UX, a11y)

- [x] **Online/offline indicator static.** Only checked at render. Add `online`/`offline` event listeners.
- [x] **Accessibility gaps.** (skip link, focus, aria labels, chart aria) (skip link, focus, chart aria) No skip link, no focus management on route change, aria labels partial, chart has no text alternative.
- [x] **formatMoney always Persian locale/digits.** English mode still shows Persian digits. Respect language.
- [x] **Theme toggle button text not localized.**
- [x] **IndexedDB upgrade handling.** (onblocked/onerror, index, version bump) (onblocked/onerror) `onupgradeneeded` only creates missing stores; `onblocked`/`onerror` not handled; no version downgrade path.
- [x] **priceRepo has no delete/update; findByProduct is O(n).** (delete/update + IDB index) (delete/update added) Add index or filter in DB.
- [x] **No pagination** in search results.
- [x] **Perf helpers unused.** (debounce/throttle/lazyLoad/chunkedRun/memoize used) (debounce used) `debounce`, `throttle`, `lazyLoad`, `chunked`, `memoize` defined but not used. Either use (debounce search input) or remove.
- [x] **Security helpers partially used.** (safeLog/redact/validateInput/secureStore used) (safeLog + validateInput used) `safeLog`/`redact`/`validateInput`/`secureStore` unused. Use `safeLog` for errors.
- [x] **Collector perf/security helpers unused.** (qualityCheck used) `qualityCheck` exists but pipeline doesn't call it.
- [x] **No error toast.** Errors only via alert() or inline. Add a toast.
- [x] **No loading state for storage init failure.** If IndexedDB fails, app silently uses in-memory; user not informed.
- [x] **clearData does not reload sources/userSources.** Fix: reload after clear.
- [x] **User source toggle doesn't update `enabled` in DB on toggle** — it does save. OK but verify.

## P4 — Low (maintainability, nice-to-have)

- [x] **Magic strings for routes.** (ROUTES constant) (ROUTES documented) Extract to constants.
- [x] **Code duplication** (acceptable) in repository factories (similar findAll/save/delete). Acceptable for single file.
- [x] **Single 84KB file.** (scripts split into src/*.js) (out of scope) Hard to navigate; consider build step (out of scope per project rules).
- [x] **CSS: no `prefers-color-scheme` media query.** Only manual toggle.
- [ ] **No TypeScript.** (out of scope; no compiler available offline) (out of scope) Out of scope.
- [x] **Test fragility.** (shared tests/helpers/load.js) (out of scope) Tests extract script blocks by string matching; breaks on formatting changes. Consider a small build to split modules.
- [x] **CI: no lint for HTML/JS.** (node --check step added) (out of scope) Add eslint or at least `node --check` on extracted scripts.
- [x] **CI: no APK size report.** (step added) (out of scope)
- [x] **No release signing.** (signing config via env) (out of scope) Debug only.
- [x] **No UI tests.** (Playwright smoke spec added) (out of scope) Add Playwright smoke.
- [x] **State fields unused.** (state.loading removed) `state.loading`, `state.repos` (used). Clean up `state.loading`.
- [x] **`state.db` may be null** (guards exist) if storage module missing; guards exist. OK.
- [x] **`createStorage` version hardcoded to 2.** (bumped to 3) Bump when schema changes; document.

## Already done (for reference)

- [x] Storage repos aligned (save/delete/findAll, update, clearAll, sourceRepo).
- [x] CSP relaxed to connect-src *.
- [x] Chart rendering (canvas).
- [x] i18n dir/lang.
- [x] Error boundary in render.
- [x] Offline indicator (static).
- [x] Perf/security helpers defined.
- [x] Cache in search.
- [x] IndexedDB version 2.
- [x] clearData uses clearAll.
- [x] User-managed price sources in settings/sources view.
- [x] Enable/disable sources.
- [x] 63 tests pass.

## Suggested next sprint order

1. P1-1 (CI tests) — 5 min, high value.
2. P1-2 + P1-8 (persist search results + prices) — unblocks chart/alerts/analytics.
3. P1-3 (alert evaluation) — depends on P1-2.
4. P1-4, P1-5, P1-6, P1-7.
5. P2-1..P2-4 (analytics, sources, i18n).
6. P3 items as polish.