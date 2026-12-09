# دستور راهبری Skillها — پروژه قیمت‌یاب

مخزن اصلی: https://github.com/farshid78/gheymat

## قانون راهبری

برای هر درخواست، ابتدا تشخیص بده کدام Skillها مرتبط‌اند؛ سپس فایل `SKILL.md` همان مهارت‌ها را کامل بخوان و دستورالعمل آن‌ها را در کنار مأموریت اصلی اجرا کن. فقط به نام یا توضیح کوتاه Skill اکتفا نکن.

### انتخاب Skill بر اساس نوع کار

| نوع کار | Skillهای لازم |
|---|---|
| شناخت پروژه، ممیزی کلی، کشف کد ناقص و ارتباطات قطع‌شده | `gheymat-project-audit` |
| تغییر Java/Kotlin، Activity، Service، Manifest، Gradle یا Runtime اندروید | `gheymat-android-engineering` + `gheymat-qa-debugging` |
| تغییر HTML، CSS، JavaScript، نمایش وب یا نسخه وب | `gheymat-html-web` + `gheymat-persian-rtl-ui` + `gheymat-qa-debugging` |
| افزودن یا اصلاح فروشگاه/منبع قیمت | `gheymat-price-source-adapters` + `gheymat-product-matching-pricing` + `gheymat-qa-debugging` |
| اصلاح محاسبه قیمت، واحد، تخفیف یا تطبیق کالا | `gheymat-product-matching-pricing` + `gheymat-qa-debugging` |
| تغییر Database، Cache، تاریخچه، علاقه‌مندی یا تنظیمات | `gheymat-local-data-storage` + `gheymat-qa-debugging` |
| بازطراحی UI، RTL، فونت، اندازه صفحه و دسترس‌پذیری | `gheymat-persian-rtl-ui` + Skill فنی همان پلتفرم |
| باگ، Crash، تست، Regression یا اثبات عملکرد | `gheymat-qa-debugging` + Skill حوزه مربوط |
| Workflow، Build، Artifact یا APK | `gheymat-github-actions-apk` |
| بررسی امنیت، مجوزها، Secrets، حافظه یا سرعت | `gheymat-security-performance` + Skill حوزه مربوط |
| انتشار یا تحویل نهایی | `gheymat-project-audit` + `gheymat-qa-debugging` + `gheymat-github-actions-apk` + `gheymat-security-performance` |

## قوانین مشترک همه Skillها

1. سورس واقعی مخزن مرجع است؛ درباره ساختار، زبان، معماری یا فایل‌ها حدس نزن.
2. پیش از هر تغییر، `git status`، شاخه، Commit جاری و تغییرات کاربر را بررسی کن.
3. تغییرات موجود کاربر را بدون اجازه بازنویسی یا حذف نکن.
4. پروژه را از صفر نساز و معماری را صرفاً به‌خاطر سلیقه عوض نکن.
5. داده Mock را با داده واقعی اشتباه نگیر.
6. قابلیت فقط وقتی کامل است که جریان آن از اقدام کاربر تا داده و نتیجه نهایی برقرار باشد.
7. برای هر ایراد، شواهد شامل مسیر فایل، کلاس/تابع و شماره خط ارائه کن.
8. قبل از اصلاح، علت ریشه‌ای را مشخص کن؛ سپس تست بازگشت‌پذیر اضافه یا تکمیل کن.
9. تست، Build، نصب، اجرا، انتشار Artifact و Commit را فقط در صورت اجرای واقعی موفق اعلام کن.
10. در صورت نبود دسترسی یا محیط لازم، وضعیت را `Blocked` یا `Not Tested` ثبت کن.
11. هیچ Commit، Push، Tag، Release، حذف داده یا تغییر مخرب Git بدون اجازه صریح انجام نده.
12. در پایان هر کار، فایل‌های تغییرکرده، دلیل تغییر، تست‌های اجراشده، نتیجه واقعی و محدودیت‌های باقی‌مانده را گزارش کن.

## رابطه با پرامپت اصلی

پرامپت جامع عیب‌یابی/توسعه قیمت‌یاب، هدف و معیار پذیرش را تعیین می‌کند. این Skillها روش تخصصی انجام کار را تعیین می‌کنند. در صورت تعارض، ابتدا از تغییر مخرب جلوگیری کن، سورس و وضعیت واقعی پروژه را بررسی کن و تعارض را با شواهد گزارش بده؛ هیچ دستور را با حدس تفسیر نکن.
