---
name: gheymat-android-engineering
description: توسعه، بازبینی و عیب‌یابی نسخه Android قیمت‌یاب شامل Java/Kotlin، Activity، Fragment، Service، Manifest، Gradle، Lifecycle، مجوزها، شبکه و Runtime. هنگام تغییر یا بررسی کد Android از این مهارت استفاده کن.
---

# مهارت مهندسی Android قیمت‌یاب

## اصل شروع

ابتدا پروژه را از روی Repository شناسایی کن. زبان، Package، minSdk/targetSdk/compileSdk، نسخه Gradle و Android Gradle Plugin را فرض نکن. ساختار موجود را ادامه بده و بی‌دلیل معماری یا زبان را مهاجرت نده.

## بررسی ساخت و پیکربندی

- Gradle Wrapper، Pluginها، Dependencyها، Repositoryها، Version Catalog و تنظیمات هر Variant را بررسی کن.
- `AndroidManifest.xml` و Manifestهای ماژول‌ها را از نظر Componentها، exported، intent-filter، permission و provider بررسی کن.
- بررسی کن تنظیمات Debug و Release با هم تداخل نداشته باشند.
- Dependency تکراری، ناسازگار، منسوخ یا بیش‌ازحد را با شواهد ارزیابی کن.
- تنظیمات signing و Secrets را از سورس جدا نگه دار.

## مسیرهای Runtime

برای هر قابلیت مهم، مسیر واقعی رویداد تا نتیجه را بررسی کن:

1. ورودی کاربر و Listener/Callback.
2. اعتبارسنجی ورودی.
3. Controller/ViewModel/UseCase متناسب با معماری واقعی.
4. Repository و DataSource.
5. عملیات شبکه یا Database.
6. مدیریت خطا و تغییر State.
7. نمایش نتیجه در UI.

## Lifecycle و پایداری

- Activity/Fragment lifecycle، configuration changes و process recreation.
- جلوگیری از نگه‌داری Reference به Activity/Context نابودشده.
- لغو درخواست‌ها و کارهای پس‌زمینه هنگام خروج یا تغییر وضعیت.
- جلوگیری از اجرای Network/Database سنگین روی Main Thread.
- بررسی Thread safety، هم‌زمانی، race condition و اجرای دوباره ناخواسته.
- بررسی Coroutine/Executor/Handler/WorkManager فقط اگر در پروژه استفاده می‌شوند.
- مدیریت Timeout، cancellation، rejection و خطاهای callback.
- آزادسازی Cursor، Stream، Bitmap، Listener و منابع دیگر.

## مجوزها و امنیت پلتفرم

- فقط Permission لازم برای قابلیت واقعی را درخواست کن.
- وضعیت Granted/Denied/Permanently Denied و لغو مجوز را مدیریت کن.
- رفتار نسخه‌های Android هدف را با مستندات جاری و targetSdk پروژه تطبیق بده.
- exported Componentها، deep link، FileProvider، WebView و Intentها را بررسی کن.
- اطلاعات حساس را در Logcat، Analytics یا فایل موقت ثبت نکن.

## UI و Navigation

- دکمه‌ها و مسیرهای Navigation را به عملیات واقعی متصل کن.
- Loading/Empty/Error/Success را مدیریت کن.
- وضعیت صفحه بعد از Rotation یا بازگشت از صفحه دیگر بی‌دلیل از دست نرود.
- لمس تکراری نباید عملیات تکراری یا درخواست چندباره ایجاد کند.
- برای UI فارسی، Skill `gheymat-persian-rtl-ui` را نیز فراخوانی کن.

## تست و تأیید

- Unit Test برای منطق و ViewModel.
- Integration Test برای Repository/Database/Network با Fake قابل تشخیص.
- Instrumentation/UI Test برای مسیرهای حیاتی، در صورت وجود محیط.
- Build واقعی variant مربوطه.
- در صورت دسترسی، نصب APK روی Emulator/دستگاه و اجرای مسیرهای اصلی.
- لاگ Crash و خطای Runtime را بررسی کن؛ Build موفق را معادل اجرای سالم ندان.

## ممنوعیت‌ها

- برای سبز کردن Build، حذف تست یا تضعیف Assertion ممنوع.
- استفاده از API منسوخ بدون بررسی نیاز و جایگزین ممنوع.
- مهاجرت گسترده به Compose، معماری جدید یا کتابخانه جدید بدون توجیه ممنوع.
- ثبت اطلاعات شخصی/قیمت حساس یا کلید API در Log ممنوع.

## گزارش

تغییرات را با مسیر فایل و متد، علت ریشه‌ای، تست اجراشده و نتیجه واقعی گزارش کن. اگر نصب یا اجرای واقعی ممکن نیست، صریحاً `Not Tested` اعلام کن.
