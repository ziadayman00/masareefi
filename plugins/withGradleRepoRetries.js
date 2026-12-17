const { withGradleProperties } = require('@expo/config-plugins');

/**
 * جرادي بيسقط أحيانًا وهو بينزّل حزمة من Maven Central، مش لأنه حاجة في التطبيق:
 * مرة رجّع 429، ومرة 404 لحزمة موجودة (hermes-android-release.aar رجعت 200 بعدها
 * بشوية). الحالتين بيوقعوا البيلد كله عند أول تنزيل بيفشل.
 *
 * فبنخلي جرادي يعيد المحاولة بنفسه ٥ مرات بفاصل بيزيد، بدل ما البيلد يبقى أحمر
 * بسبب الشبكة. الإعدادات دي system properties، فبتتكتب بـ systemProp.
 */
const PROPS = {
  'systemProp.org.gradle.internal.repository.max.retries': '5',
  'systemProp.org.gradle.internal.repository.initial.backoff': '1500',
};

module.exports = function withGradleRepoRetries(config) {
  return withGradleProperties(config, (cfg) => {
    for (const [key, value] of Object.entries(PROPS)) {
      const existing = cfg.modResults.find(
        (item) => item.type === 'property' && item.key === key,
      );
      if (existing) existing.value = value;
      else cfg.modResults.push({ type: 'property', key, value });
    }
    return cfg;
  });
};
