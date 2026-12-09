# گزارش ممیزی کامل قیمت‌یاب (Gheymat)

تاریخ: ۲۰۲۶-۱۲-۰۹ · شاخه: `main` · Commit پایه: `3d471ee`
وضعیت Git در پایان: تغییرات مرحلهٔ ممیزی، Commit نشده و Push نشده.

---

## A. ممیزی کلی

### ساختار واقعی پروژه

| بخش | واقعیت |
|---|---|
| نسخه وب | `index.html` + `ui.js` + ۹ ماژول `gheymat-*.js` در ریشه. یک اپ تک‌صفحه‌ای محلی. |
| Android | پوستهٔ WebView داخل `Gheymat-Stage1.zip` (Kotlin، AGP 8.5.2، Gradle 8.7، compileSdk 34، minSdk 24). |
| ذخیره‌سازی | IndexedDB نسخهٔ ۴ + fallback در حافظه؛ تنظیمات در localStorage. |
| منابع داده | فقط منبع Mock («mock-demo»). Digikala/Torob/Emalls صریحاً `unsupported`. |
| تست | ۶۶ تست Node (`node --test`) در ۱۰ فایل + یک spec پلی‌رایت که اجرا نمی‌شود. |
| CI | یک workflow: `Gheymat - Validate and Build`. |
| مستندات | README و PROGRESS_CHECKLIST قدیمی و نادرست بودند (HTML تک‌فایل، ۶۳ تست، «همه‌چیز کامل»). |

### بخش‌های بررسی‌شده

همهٔ ۱۱ فایل منبع وب، ۱۰ فایل تست، `index.html`، ZIP کامل (۳۷ فایل)، Gradle، Manifest، Kotlin، layout/styles/strings، workflow و مستندات. ۱۰۰٪ فایل‌های سورس خوانده شدند.

### نتیجهٔ کلی Baseline

- نسخهٔ وب واقعاً اجرا می‌شود، اما چند قابلیت اصلی آن شکسته بود: نمودار تاریخچه همیشه خالی، هشدارها هرگز فعال نمی‌شدند، حذف علاقه‌مندی کاری نمی‌کرد، و تم تاریک در حالت سیستم کارت‌های غیرقابل‌خواندن می‌ساخت.
- CI از Commit `43b067e` به بعد در **همهٔ ۶ اجرا** با «۰ Job» شکست خورده بود؛ یعنی workflow حتی شروع نمی‌شد.
- APK فعلی وجود ندارد. آخرین APK موفق مربوط به Commit `49ea6f5` است، یعنی **قبل از** بازآرایی فایل‌ها؛ پس نمایندهٔ کد فعلی نیست.
- هیچ منبع قیمت واقعی متصل نیست. Mock برچسب‌نخورده در نتایج ظاهر می‌شد.

---

## B. اصلاحات انجام‌شده

| فایل | تغییر |
|---|---|
| `.github/workflows/android-ci.yml` | بازنویسی کامل: رفع خطای YAML، اجرای تست‌های ریشه، `node --check`، بررسی هم‌خوانی assetهای ZIP با سورس، ساخت همیشگی wrapper، نصب build-tools، انتشار دو Artifact (APK و HTML). |
| `gheymat-storage.js` | باز کردن رکوردهای `{_k,v}` در `allByIndex` و `findByProduct`؛ رد کردن `onblocked` به‌جای معلق ماندن. |
| `gheymat-domain.js` | افزودن `type`، `triggered`، `sellerId`، `dropPercent` به مدل `PriceAlert` تا هشدار پس از ذخیره معنا داشته باشد. |
| `gheymat-alerts.js` | fallback برای هشدارهای قدیمی بدون `type`. |
| `gheymat-collector.js` | فیلتر محلی داده‌های Mock بر اساس query. |
| `gheymat-sources.js` | جلوگیری از فعال‌سازی منبع بدون Adapter؛ افزودن `reason` به خروجی فهرست. |
| `ui.js` | رفع حذف علاقه‌مندی، ذخیره و نمایش هشدار فعال‌شده، حذف هشدار تکراری، اعتبارسنجی هدف قیمت، درخواست مجوز Notification، برچسب Mock، تبدیل نمایش ریال/تومان، فهرست منابع فعال، جلوگیری از علاقه‌مندی تکراری، تم اولیه بر اساس سیستم. |
| `index.html` | حذف بلوک ناقص `prefers-color-scheme` که متغیرهای تم را نصفه بازنویسی می‌کرد. |
| `tests/*` | ۳ تست جدید (هشدار پس از ذخیره، باز کردن رکورد ایندکس، فیلتر Mock) و اصلاح query تست‌ها. |
| `Gheymat-Stage1.zip` | بازسازی با assetها و تست‌های هم‌خوان؛ `MainActivity` با `WebViewAssetLoader`؛ نسخه 0.9.0؛ launcher با Gradle 8.7. |
| `AGENTS.md`, `AGENT_ROUTING.md`, `PROJECT_CONTEXT.md`, `skills/` | نصب بستهٔ مهارت‌ها (مرحلهٔ قبل). |
| `AUDIT_REPORT.md` | همین گزارش. |

فایل حذف‌شده: هیچ.

### تست‌های اجراشده

| تست | نتیجه |
|---|---|
| `node --test tests/*.test.js` (ریشه) | **۶۶/۶۶ Pass** |
| همان تست‌ها از نسخهٔ استخراج‌شدهٔ ZIP | **۶۶/۶۶ Pass** |
| `node --check` روی ۱۱ فایل JS | Pass |
| تحلیل YAML با پارسر | Pass |
| هم‌خوانی ۱۱ asset با سورس | Pass |
| تست مرورگر واقعی (Chrome headless، ۲۳ بررسی) | **۲۳/۲۳ Pass** |
| کنتراست کارت در تم تاریک | **12.3:1** |

---

## C. باگ‌ها

### B-01 — CI حتی شروع نمی‌شد

**شدت:** P0
**فایل:** `.github/workflows/android-ci.yml` (خط ۵۱ نسخهٔ قبل)
**بخش:** workflow / step «Lint extracted inline script»
**وضعیت فعلی:** هر اجرا از `43b067e` تا `3d471ee` (۶ اجرا) با صفر Job شکست می‌خورد. اجرای `48388721562` در ۰ ثانیه پایان یافت.
**رفتار مورد انتظار:** workflow parse شود و Jobها اجرا شوند.
**علت ریشه‌ای:** خطوط Python داخل heredoc در ستون ۰ نوشته شده بودند؛ در YAML این کار block scalar را می‌بندد و فایل نامعتبر می‌شود. پارسر: `Implicit keys need to be on a single line at line 51`.
**بازتولید:** هر Push به `main`.
**تأثیر:** ساخت APK و Artifact کاملاً متوقف.
**روش اصلاح:** حذف heredoc؛ `node --check` روی همهٔ فایل‌های JS؛ بازنویسی workflow.
**تست:** YAML جدید با پارسر OK. اجرای واقعی Actions انجام نشد (بدون Push).
**نتیجه:** Fixed (از نظر ساختار) — اجرای واقعی: Not Tested.

### B-02 — تاریخچهٔ قیمت و نمودار همیشه خالی بودند

**شدت:** P1
**فایل:** `gheymat-storage.js:20-21, 36`
**بخش:** `IDB.allByIndex` / `priceRepo.findByProduct`
**وضعیت فعلی:** ایندکس IndexedDB رکوردهای `{_k,v}` برمی‌گرداند، اما کد روی `v.productId` فیلتر می‌کرد؛ نتیجه همیشه `[]` بود. نمودار «داده‌ای برای نمودار نیست» نشان می‌داد.
**رفتار مورد انتظار:** قیمت‌های ذخیره‌شدهٔ همان محصول برگردند.
**علت ریشه‌ای:** نبود unwrap در مسیر index؛ تست‌های قبلی فقط با InMemory کار می‌کردند که wrap ندارد.
**تأثیر:** تاریخچه، نمودار، هشدارهای مبتنی بر قیمت ذخیره‌شده.
**اصلاح:** unwrap در `allByIndex` و در `findByProduct`.
**تست:** تست جدید «price findByProduct unwraps IndexedDB index records»; در مرورگر نمودار ۴۲۶ پیکسل رنگ‌شده drew.
**نتیجه:** Fixed.

### B-03 — هشدار پس از ذخیره `type` را از دست می‌داد

**شدت:** P1
**فایل:** `gheymat-domain.js:61-64`
**بخش:** مدل `PriceAlert`
**وضعیت فعلی:** `Alerts.createAlert` فیلد `type` می‌ساخت، اما مدل آن را در فهرست فیلدها نداشت. پس از save/load، `type` حذف می‌شد و `evaluate` همیشه `false` برمی‌گرداند.
**رفتار مورد انتظار:** هشدار هدف پس از ذخیره هم ارزیابی شود.
**علت ریشه‌ای:** ناهم‌خوانی مدل ذخیره‌سازی با قرارداد Alerts.
**تأثیر:** کل قابلیت هشدار قیمت.
**اصلاح:** افزودن `type/triggered/sellerId/dropPercent` به مدل و fallback در `evaluate`.
**تست:** تست «alert type survives storage and still evaluates» + E2E.
**نتیجه:** Fixed.

### B-04 — وضعیت «فعال شد» ذخیره و رندر نمی‌شد

**شدت:** P1
**فایل:** `ui.js:139-170`
**بخش:** `notifyTriggered`
**وضعیت فعلی:** `evaluateAll` خودش `alert.triggered=true` می‌گذاشت؛ سپس `notifyTriggered` شرط `if (!a.triggered)` را بررسی می‌کرد و هیچ‌وقت ذخیره/رندر نمی‌کرد. Toast می‌آمد ولی کارت هشدار تغییری نمی‌کرد و هر ۶۰ ثانیه تکرار می‌شد.
**رفتار مورد انتظار:** یک اعلان، ذخیرهٔ وضعیت، نمایش «فعال شد»، بدون تکرار.
**علت ریشه‌ای:** تغییر state در دو لایه بدون قرارداد روشن.
**تأثیر:** هشدارها، اعلان تکراری.
**اصلاح:** علامت‌گذاری و ذخیرهٔ قطعی هر هشدار فعال، dedupe بر اساس `id`، سپس `loadAlerts` و رندر.
**تست:** E2E: کارت «فعال شد» نشان می‌دهد و reload هم آن را نگه می‌دارد.
**نتیجه:** Fixed.

### B-05 — دکمهٔ حذف علاقه‌مندی کاری نمی‌کرد

**شدت:** P1
**فایل:** `ui.js:764`
**بخش:** `removeWatchlist`
**وضعیت فعلی:** دکمه `productId` را می‌فرستاد، اما کلید رکورد `id` (`w_...`) است؛ `delete` هیچ رکوردی را حذف نمی‌کرد و آیتم برمی‌گشت.
**رفتار مورد انتظار:** حذف و ماندگاری حذف.
**علت ریشه‌ای:** استفادهٔ کلید اشتباه بین UI و Repository.
**تأثیر:** علاقه‌مندی‌ها.
**اصلاح:** ارسال `w.id` و حذف با همان کلید.
**تست:** E2E: حذف + reload، هر دو Pass.
**نتیجه:** Fixed.

### B-06 — جستجو query را اعمال نمی‌کرد

**شدت:** P1
**فایل:** `gheymat-collector.js:131`
**بخش:** `MockAdapter.fetchRaw`
**وضعیت فعلی:** هر query همان دو آیتم دمو را برمی‌گرداند؛ جستجوی «لپ‌تاپ» گوشی هم نشان می‌داد.
**رفتار مورد انتظار:** منبع بدون جستجوی سمت سرور، داده‌اش را محلی فیلتر کند.
**علت ریشه‌ای:** Adapter دمو query را نادیده می‌گرفت.
**تأثیر:** جستجو، آمار، تاریخچه.
**اصلاح:** فیلتر substring روی نام.
**تست:** تست واحد + E2E («گوشی» = ۱ کارت). تست‌های قبلی که به رفتار بدون فیلتر وابسته بودند اصلاح شدند.
**نتیجه:** Fixed.

### B-07 — Gradle ناسازگار در ZIP

**شدت:** P1
**فایل:** `Gheymat-Stage1.zip → gradlew` و workflow
**بخش:** build Android
**وضعیت فعلی:** launcher جعلی Gradle **9.6.0** دانلود می‌کرد، در حالی که properties روی **8.7** و AGP 8.5.2 بود. CI فقط وقتی wrapper را repair می‌کرد که `gradlew` نبود؛ پس هرگز repair نمی‌شد.
**رفتار مورد انتظار:** Gradle 8.7، هم‌خوان با AGP.
**علت ریشه‌ای:** دو منبع نسخه + شرط repair معیوب.
**تأثیر:** ساخت APK.
**اصلاح:** CI همیشه `gradle wrapper` می‌سازد؛ launcher نسخه را از properties می‌خواند.
**تست:** فقط تحلیل ایستا و YAML. **کامپایل و Build اجرا نشد** (بدون JDK/SDK).
**نتیجه:** Partially Fixed / Not Tested.

### B-08 — IndexedDB قفل‌شده برنامه را معلق می‌کرد

**شدت:** P2
**فایل:** `gheymat-storage.js:15`
**بخش:** `IDB.open`
**وضعیت فعلی:** `onblocked` خالی بود؛ Promise هرگز resolve/reject نمی‌شد و اپ در حالت خالی می‌ماند.
**رفتار مورد انتظار:** fallback به حافظه + پیام.
**علت ریشه‌ای:** مدیریت ناقص رویداد.
**اصلاح:** reject و استفاده از مسیر catch موجود.
**تست:** تحلیل مسیر؛ تست خودکار ندارد.
**نتیجه:** Fixed (کد) — Not Tested (سناریوی قفل واقعی).

### B-09 — تم تاریک سیستم، کارت‌ها را غیرقابل‌خواندن می‌کرد

**شدت:** P2
**فایل:** `index.html` (انتهای `<style>`) + `ui.js` (`loadSettings`)
**بخش:** تم
**وضعیت فعلی:** بلوک `@media (prefers-color-scheme: dark)` فقط بخشی از متغیرها را عوض می‌کرد؛ `--surface-2` روشن می‌ماند. کارت‌ها روشن با متن روشن → کنتراست حدود ۱.۳:۱.
**رفتار مورد انتظار:** یک منبع تم، کنتراست حداقل ۴.۵.
**علت ریشه‌ای:** دو منبع تعریف تم با پوشش ناقص.
**اصلاح:** حذف بلوک؛ تم اولیه از `matchMedia` و `data-theme`.
**تست:** اسکرین‌شات قبل/بعد + اندازه‌گیری: **12.3:1**.
**نتیجه:** Fixed.

### B-10 — هدف قیمت نامعتبر پذیرفته می‌شد

**شدت:** P2
**فایل:** `ui.js:815`
**بخش:** `createAlertPrompt`
**وضعیت فعلی:** مقدار خالی → `0`، منفی هم قبول می‌شد.
**رفتار:** فقط عدد متناهی و بزرگ‌تر از صفر.
**علت:** `isNaN` تنها بررسی بود.
**اصلاح:** `isFinite(num) && num > 0` + پیام.
**تست:** E2E مسیر معتبر؛ مسیر نامعتبر تست خودکار ندارد.
**نتیجه:** Fixed.

### B-11 — منبع پشتیبانی‌نشده «فعال» می‌شد

**شدت:** P2
**فایل:** `gheymat-sources.js:122`, `ui.js` (`toggleBuiltinSource`)
**وضعیت:** `toggleSource` وضعیت Digikala/Torob را ذخیره می‌کرد بدون Adapter؛ UI آن را فعال نشان می‌داد.
**رفتار:** فقط منبع دارای Adapter قابل فعال‌سازی باشد.
**اصلاح:** `toggleSource` برای منبع بدون Adapter `false` برمی‌گرداند و UI پیام می‌دهد.
**تست:** E2E: پیام «پشتیبانی نمی‌شود» و لیبل «فعال» تغییر نکرد.
**نتیجه:** Fixed.

### B-12 — داده Mock بدون برچسب نمایش داده می‌شد

**شدت:** P2
**فایل:** `ui.js:308`
**وضعیت:** نتایج دمو مثل قیمت واقعی دیده می‌شدند.
**اصلاح:** نشان «داده آزمایشی (Mock)» روی هر ردیف `mock-demo`.
**تست:** E2E.
**نتیجه:** Fixed.

### B-13 — تنظیم ارز هیچ اثری نداشت

**شدت:** P2
**فایل:** `ui.js:101`
**وضعیت:** `formatMoney` همیشه واحد آیتم را می‌چسباند؛ تغییر ریال/تومان فقط ذخیره می‌شد.
**اصلاح:** تبدیل نمایشی یک‌مرحله‌ای IRR↔IRT و استفادهٔ واحد انتخاب‌شده.
**تست:** E2E: ۱۰٬۰۰۰٬۰۰۰ IRR → ۱٬۰۰۰٬۰۰۰ IRT.
**نتیجه:** Fixed.

### B-14 — علاقه‌مندی تکراری

**شدت:** P2
**فایل:** `ui.js:682`
**وضعیت:** هر بار کلیک، رکورد جدید می‌ساخت.
**اصلاح:** بررسی وجود `productId` و پیام.
**تست:** تحلیل؛ E2E فقط مسیر اول را پوشش داد.
**نتیجه:** Fixed (کد).

### B-15 — مجوز Notification هرگز درخواست نمی‌شد

**شدت:** P2
**فایل:** `ui.js` (`createAlertPrompt`)
**وضعیت:** `requestPermission` وجود داشت ولی صدا زده نمی‌شد؛ اعلان سیستم هرگز فعال نمی‌شد.
**اصلاح:** درخواست هنگام ساخت اولین هشدار + Toast درون‌برنامه‌ای به‌عنوان fallback.
**تست:** در headless نتیجهٔ مجوز قابل ارزیابی نیست → Not Tested.
**نتیجه:** Partially Fixed.

### B-16 — دلیل Unsupported نمایش داده نمی‌شد

**شدت:** P3 — `gheymat-sources.js:164` + view. اصلاح شد.

### B-17 — شمارندهٔ «منابع» گمراه‌کننده بود

**شدت:** P3 — «منابع: ۴» شامل منابع خاموش. اصلاح: «منابع فعال».

---

## D. موارد باقی‌مانده

| ID | شدت | مورد | وضعیت |
|---|---|---|---|
| B-18 | P2 | هشدار فقط وقتی اپ باز است (route/alerts + هر ۶۰ ثانیه)؛ در WebView پس‌زمینه متوقف می‌شود. بدون Backend، Push دائمی ممکن نیست. | Partially Working / Blocked (پلتفرم) |
| B-19 | P1 | هیچ منبع قیمت واقعی متصل نیست؛ Digikala/Torob/Emalls بدون API مجاز. | Unsupported |
| B-20 | P2 | مقایسهٔ گروهی، صفحهٔ جزئیات محصول، «ارزان‌ترین»، فیلتر و مرتب‌سازی وجود ندارد. فقط فهرست پیشنهادها. | Not Implemented |
| B-21 | P2 | هر جستجو یک رکورد قیمت جدید می‌سازد، حتی با مقدار یکسان. سیاست dedup/retention ندارد. | Unfixed (نیازمند تصمیم) |
| B-22 | P3 | `FX` تکراری در `gheymat-domain.js:33` و `gheymat-collector.js:41` با نرخ ثابت USD/EUR. | Unfixed |
| B-23 | P3 | `PriceHistory.min/max/avg` از `amount` استفاده می‌کند نه `amountIRR`. | Unfixed (Logic Only) |
| B-24 | P3 | کارت هشدار شناسهٔ خام (`p_گوشی_نمونه`) را نشان می‌دهد. | Unfixed |
| B-25 | P3 | i18n فقط nav و چند رشته؛ باقی UI فارسی است. | Partially Working |
| B-26 | P3 | CSP شامل `script-src 'unsafe-inline'` و `connect-src *` است. | Unfixed (سازگاری file://) |
| B-27 | P3 | `tests/ui/smoke.spec.js` به Playwright نیاز دارد، اما `package.json` و dependency وجود ندارد. | Not Tested |
| B-28 | P3 | `PROGRESS_CHECKLIST.md`/`AUDIT_CHECKLIST.md` ادعاهای قدیمی و نادرست دارند. | Unfixed (مستند تاریخی) |
| B-29 | Blocked | Android compile/runtime تست نشد؛ بدون JDK/SDK/Emulator. تغییر `WebViewAssetLoader` کامپایل نشده. | Not Tested |
| B-30 | P3 | Import وجود ندارد؛ Export در E2E دانلود نشد. | Not Implemented / Not Tested |
| B-31 | P3 | آیکون اختصاصی اپ ندارد؛ Release signing فقط با Secret محیطی. | Not Implemented |

---

## E. ماتریس قابلیت‌ها

| قابلیت | پیاده‌سازی کد | اتصال به UI | اتصال به داده | تست عملی | وضعیت |
|---|---|---|---|---|---|
| جستجو با متن | `doSearch` + pipeline | بله | منبع Mock | E2E | Partially Working (بدون منبع واقعی) |
| اعتبارسنجی ورودی خالی/طول | `sanitizeText` + `doSearch` | بله | — | E2E + تست | Fully Working |
| نمایش فهرست پیشنهادها | `views.search` | بله | IndexedDB | E2E | Fully Working |
| صفحهٔ جزئیات محصول | ندارد | — | — | — | Not Implemented |
| مقایسهٔ گروهی چند فروشنده | ندارد (فهرست تخت) | — | — | — | Not Implemented |
| نمایش ارزان‌ترین | ندارد | — | — | — | Not Implemented |
| فیلتر/مرتب‌سازی | `SearchQuery` بدون استفاده | خیر | خیر | خیر | Not Implemented |
| منبع Mock | `MockAdapter` | بله | داده ثابت | E2E | Mock/Test Only |
| منابع واقعی | Unsupported | خیر | خیر | خیر | Blocked (External) |
| منبع JSON کاربر | `GenericJsonAdapter` | بله | URL ذخیره‌شده | فقط افزودن/ماندگاری | Not Tested (CORS/endpoint) |
| تطبیق محصول | `Matching` | خیر (گروه‌بندی در UI نیست) | خیر | تست واحد | Logic Only |
| Dedup قیمت | `dedupePrices` | بله | بله | تست واحد | Fully Working |
| نرمال‌سازی ارز | `normalizeCurrency` + نمایش | بله | بله | E2E + تست | Fully Working (IRR/IRT) |
| تاریخچهٔ قیمت | `priceRepo` | بله | IndexedDB | تست + E2E | Fully Working |
| نمودار تاریخچه | `drawChart` | بله | IndexedDB | E2E (۴۲۶px) | Fully Working |
| علاقه‌مندی افزودن | `addToWatchlist` | بله | IndexedDB | E2E | Fully Working |
| علاقه‌مندی حذف | `removeWatchlist` | بله | IndexedDB | E2E | Fully Working |
| ماندگاری پس از Restart | IndexedDB | بله | بله | E2E (reload) | Fully Working (وب) |
| ساخت هشدار هدف | `createAlertPrompt` | بله | IndexedDB | E2E | Fully Working |
| ارزیابی هشدار | `evaluateAlertsCurrent` | بله | DB + نتایج | E2E | Partially Working (فقط اپ باز) |
| جلوگیری از هشدار تکراری | `triggered` | بله | بله | E2E | Fully Working |
| مجوز Notification | `requestPermission` | بله | مرورگر | — | Not Tested |
| تنظیم زبان | I18N + `applyLanguage` | بله | localStorage | E2E | Partially Working |
| تنظیم ارز | `formatMoney` | بله | localStorage | E2E | Fully Working |
| منابع: فعال/غیرفعال | `toggleSource` | بله | localStorage | E2E | Fully Working |
| منابع کاربر CRUD | `userSources` | بله | IndexedDB | افزودن + ماندگاری | Partially Working |
| Export | `downloadExport` | بله | همهٔ storeها | — | Not Tested |
| Import | ندارد | — | — | — | Not Implemented |
| پاک‌سازی داده | `clearData` | بله | IndexedDB | تحلیل | Not Tested |
| Offline/Online | رویداد `online/offline` | بله | — | E2E غیرمستقیم | Partially Working |
| پوستهٔ Android | `MainActivity` + AssetLoader | — | IndexedDB روی https | — | Not Tested |
| ساخت APK | workflow | — | — | — | Blocked |

---

## F. Build و CI/CD

- Workflow: `Gheymat - Validate and Build` (`.github/workflows/android-ci.yml`).
- Baseline: ۶ اجرای آخر روی `main` همه Failure با **۰ Job**؛ آخرین: `48394999501` روی `3d471ee` (۲۰۲۶-۱۲-۰۹T20:12Z).
- علت: خطای YAML (B-01). اصلاح شد؛ YAML جدید پارس می‌شود.
- آخرین اجرای موفق: `48388656536` روی `49ea6f5` (قبل از بازآرایی). Artifact: `Gheymat-Debug-APK`، ۲٬۹۵۸٬۰۴۱ بایت، Artifact ID `16329340323`.
- این APK **قدیمی** است و کد فعلی را نمایندگی نمی‌کند.
- اجرای جدید ممکن نشد: تغییرات Commit/Push نشده‌اند و Push بدون اجازهٔ صریح مجاز نیست. JDK و Android SDK هم روی این سیستم نصب نیستند (`java` پیدا نشد).
- نتیجهٔ تست/Lint/Build اندروید: **Not Tested**.
- وضعیت APK: **Blocked** (نبود اجرای Actions و نبود ابزار محلی).

## G. نسخهٔ HTML

- مسیر: `C:\Users\Farshid\Desktop\gheymat\index.html` + ۱۰ فایل JS کنار آن.
- اجرا: با وب‌سرور محلی (`http://127.0.0.1:5173/index.html`) در Chrome 158 headless، اندازهٔ ۴۲۰×۹۰۰.
- ۲۳ بررسی واقعی: Home، جستجو، ورودی خالی، برچسب Mock، علاقه‌مندی، حذف، ماندگاری reload، نمودار، ساخت هشدار، فعال‌شدن هشدار، منابع، منبع کاربر، ماندگاری، ارز، زبان. همه Pass.
- خطای JS در Console: هیچ.
- کنتراست تم تاریک: ۱۲.۳:۱.
- محدودیت: با `file://` ممکن است IndexedDB در دسترس نباشد و اپ به حافظهٔ موقت بیفتد (با پیام). نسخهٔ وب برای ماندگاری به http(s) نیاز دارد.
- داده: فقط Mock. قیمت واقعی نمایش داده نمی‌شود.

## H. APK

- لینک Artifact واقعی فعلی: **ندارد**.
- تنها Artifact موجود، از اجرای قدیمی `48388656536` است و معیار پذیرش نیست.
- نصب/اجرا روی Emulator: انجام نشد (Emulator و SDK در دسترس نیست).

## I. نتیجهٔ نهایی

**PASS WITH LIMITATIONS** برای هستهٔ وب.

- هستهٔ وب با تست واقعی مرورگر و ۶۶ تست خودکار تأیید شد.
- **نسخهٔ Android: NOT VERIFIED** — نه Build شد، نه نصب. رفع باگ‌های CI فقط از نظر ساختار تأیید شده است.
- **منبع قیمت واقعی: Unsupported** — محصول فعلاً ابزار مقایسهٔ واقعی نیست؛ دموی کارا است.
- برای رسیدن به PASS کامل: Commit و Push، اجرای واقعی workflow، دریافت APK، نصب روی Emulator، و اتصال حداقل یک منبع دارای API مجاز.
