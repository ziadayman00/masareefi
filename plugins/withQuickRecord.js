const { withAndroidManifest, withDangerousMod, AndroidConfig } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

/**
 * موديول التسجيل من بره التطبيق:
 *  - تايل في الـ Quick Settings (TileService)
 *  - ودجت على الهوم (AppWidgetProvider)
 *  - اختصار بالضغط الطويل على أيقونة التطبيق (shortcuts.xml)
 *
 * التلاتة بيفتحوا التطبيق على masareefi://voice، والتطبيق بيفتح شاشة
 * الاستماع على طول من غير ما يعدّي على الشاشة الرئيسية.
 */

const SRC = path.join(__dirname, 'native');

function copyFile(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

function copyDir(from, to) {
  if (!fs.existsSync(from)) return;
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, entry.name);
    const b = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(a, b);
    else copyFile(a, b);
  }
}

const withNativeFiles = (config) =>
  withDangerousMod(config, [
    'android',
    async (cfg) => {
      const root = cfg.modRequest.platformProjectRoot; // android/
      const pkg = cfg.android?.package;
      if (!pkg) throw new Error('withQuickRecord: android.package مطلوب');
      const pkgDir = path.join(root, 'app/src/main/java', ...pkg.split('.'));
      const resDir = path.join(root, 'app/src/main/res');

      // Kotlin: بيتبدّل اسم الباكدج
      for (const f of ['RecordTileService.kt', 'RecordWidgetProvider.kt']) {
        const src = fs.readFileSync(path.join(SRC, f), 'utf8');
        fs.mkdirSync(pkgDir, { recursive: true });
        fs.writeFileSync(path.join(pkgDir, f), src.replace(/__PACKAGE__/g, pkg));
      }

      // الموارد
      copyDir(path.join(SRC, 'res'), resDir);

      // الـ shortcuts فيها اسم الحزمة
      const sc = path.join(resDir, 'xml/shortcuts.xml');
      if (fs.existsSync(sc)) {
        fs.writeFileSync(sc, fs.readFileSync(sc, 'utf8').replace(/__PACKAGE__/g, pkg));
      }

      // الودجت محتاج اسم الحزمة في الـ layout عشان المعاينة
      return cfg;
    },
  ]);

const withManifest = (config) =>
  withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults;
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);

    const service = {
      $: {
        'android:name': '.RecordTileService',
        'android:exported': 'true',
        'android:label': 'سجّل مصروف',
        'android:icon': '@drawable/ic_tile_record',
        'android:permission': 'android.permission.BIND_QUICK_SETTINGS_TILE',
      },
      'intent-filter': [
        { action: [{ $: { 'android:name': 'android.service.quicksettings.action.QS_TILE' } }] },
      ],
    };

    const receiver = {
      $: {
        'android:name': '.RecordWidgetProvider',
        'android:exported': 'true',
        'android:label': 'مصاريفي',
      },
      'intent-filter': [
        { action: [{ $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } }] },
      ],
      'meta-data': [
        {
          $: {
            'android:name': 'android.appwidget.provider',
            'android:resource': '@xml/widget_record_info',
          },
        },
      ],
    };

    app.service = app.service || [];
    if (!app.service.some((s) => s.$['android:name'] === '.RecordTileService')) app.service.push(service);

    app.receiver = app.receiver || [];
    if (!app.receiver.some((r) => r.$['android:name'] === '.RecordWidgetProvider')) app.receiver.push(receiver);

    // اختصار الضغط الطويل على MainActivity
    const activity = app.activity?.find((a) => a.$['android:name'] === '.MainActivity');
    if (activity) {
      activity['meta-data'] = activity['meta-data'] || [];
      if (!activity['meta-data'].some((m) => m.$['android:name'] === 'android.app.shortcuts')) {
        activity['meta-data'].push({
          $: { 'android:name': 'android.app.shortcuts', 'android:resource': '@xml/shortcuts' },
        });
      }
    }

    return cfg;
  });

module.exports = function withQuickRecord(config) {
  return withManifest(withNativeFiles(config));
};
