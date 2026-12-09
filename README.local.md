# قیمت‌یاب (Gheymat)

یک اپلیکیشن مقایسه و پایش قیمت محصولات، به صورت Local-first.

## ساختار

- `gheymat/index.html` — منبع حقیقت (Source of Truth) محصول. تمام منطق در HTML/JS است.
- `android/` — پوستهٔ Android (WebView Host) برای بیلد APK. فقط بارگذاری `index.html` از assets.
- `tests/gheymat.test.js` — تست‌های پایهٔ Web.

## اجرای محلی (Web)

فایل `gheymat/index.html` را در مرورگر باز کنید.

## تست

```bash
node --test tests/gheymat.test.js
```

## بیلد APK

APK توسط GitHub Actions (workflow `Gheymat Build`) بیلد می‌شود. workflow فایل HTML را در assets کپی می‌کند و APK Debug تولید می‌کند.

## وضعیت

مرحله ۱ — پایه و معماری (Baseline).