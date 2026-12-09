# Gheymat

قیمت‌یاب — اپلیکیشن مقایسه و پایش قیمت (Local-first).

- منبع حقیقت محصول: فایل HTML داخل `app/src/main/assets/index.html` (داخل ZIP).
- APK توسط GitHub Actions (workflow `Gheymat - Extract, Validate and Build`) از ZIP بیلد می‌شود.
- پوستهٔ Android یک WebView Host است که فایل HTML را از assets بارگذاری می‌کند.

وضعیت: Stage 1 (Baseline and Architecture) completed.
