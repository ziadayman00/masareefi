/**
 * فحص شيدر الزجاج قبل أي بيلد.
 *
 * الشيدر بيترجم على الجهاز وقت التشغيل بـ Skia. لو المصدر فيه غلطة، Skia
 * بيرمي استثناء، والتطبيق بينزل في السكوت للسطح الثابت — يعني غلطة إملائية
 * في الشيدر بتوصل للمستخدم على شكل «الزجاج مش شغال»، من غير أي بيلد أحمر.
 *
 * فبنترجم نفس المصدر هنا، بنفس مترجم SkSL (canvaskit)، وأي غلطة بتفشل الفحص.
 *
 * حالات حقيقية اتلقطت بيه: `half` اسم محجوز في SkSL (نوع)، و`refract` اسم
 * دالة مدمجة، فالاتنين مش مسموح يكونوا أسماء متغيّرات.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC_FILE = path.join(ROOT, 'src/glass/shaders.ts');

function grab(name) {
  const src = fs.readFileSync(SRC_FILE, 'utf8');
  const i = src.indexOf('export const ' + name + ' = `');
  if (i < 0) throw new Error('مش لاقي ' + name + ' في shaders.ts');
  const start = src.indexOf('`', i) + 1;
  const end = src.indexOf('`;', start);
  if (end < 0) throw new Error('قوس الباك-تيك مش مقفول في ' + name);
  return src.slice(start, end);
}

function main() {
  const CanvasKitInit = require(path.join(ROOT, 'node_modules/canvaskit-wasm'));
  const shaders = [
    ['LIQUID_SRC', grab('LIQUID_SRC')],
    ['RIM_SRC', grab('RIM_SRC')],
  ];
  return CanvasKitInit({
    locateFile: (f) => path.join(ROOT, 'node_modules/canvaskit-wasm/bin', f),
  }).then((ck) => {
    let failed = 0;
    for (const [name, source] of shaders) {
      let err = '';
      const effect = ck.RuntimeEffect.Make(source, (e) => {
        err = e;
      });
      if (effect) {
        console.log('ok   ' + name);
      } else {
        failed += 1;
        console.error('FAIL ' + name + '\n' + (err || 'Skia رجّع null من غير رسالة'));
      }
    }
    if (failed) {
      console.error('\n' + failed + ' شيدر مش بيترجم. الجهاز هينزل للسطح الثابت.');
      process.exitCode = 1;
    }
  });
}

main().catch((e) => {
  console.error('فحص الشيدر وقع: ' + (e && e.stack ? e.stack : String(e)));
  process.exitCode = 1;
});
