# قائمة تجهيز الإصدار

## قبل بناء Google Play

- [ ] ربط المشروع بـ Expo عبر `npx eas-cli@latest init` والتحقق من معرّف EAS.
- [ ] إعداد EAS Android credentials أو تفعيل Play App Signing؛ لا تحفظ ملفات المفاتيح في المستودع.
- [ ] التأكد من أن `android.package` ثابت وأن `android.versionCode` يزيد مع كل إصدار.
- [ ] بناء نسخة `.aab` من ملف `eas.json` بملف production.
- [ ] تثبيت نسخة Release على أجهزة اختبار ومراجعة الصوت والإشعارات والتصدير والاستيراد ومسح البيانات.
- [ ] إكمال صفحة المتجر من `docs/play-store-listing-ar.md` وإضافة لقطات شاشة حقيقية من النسخة النهائية.
- [ ] نشر سياسة `docs/privacy-policy-ar.md` على رابط HTTPS عام غير قابل للتحرير، وإضافة الرابط داخل التطبيق وفي Play Console.
- [ ] استبدال حقول المطوّر وبريد التواصل في سياسة الخصوصية.
- [ ] مراجعة خدمة التعرف الصوتي الافتراضية على أجهزة التوزيع وتعبئة نموذج Data safety بدقة، بما يشمل معالجة مزوّد النظام للصوت.
- [ ] مراجعة إقرارات الأذونات، تصنيف المحتوى، الفئة المستهدفة، وبيانات التواصل في Play Console.

## أوامر EAS

```bash
npx eas-cli@latest init
npx eas-cli@latest build --platform android --profile preview
npx eas-cli@latest build --platform android --profile production
```

ملف `preview` ينتج APK للتثبيت والاختبار الداخلي، و`production` ينتج Android App Bundle للمتجر. لا يرفع المشروع نسخة تلقائيًا إلى المتجر.
