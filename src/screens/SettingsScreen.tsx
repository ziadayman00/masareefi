import React from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { Banner, Button, Card, Chip, SectionLabel, Segmented, Toggle } from '../ui';
import { useStore } from '../store';
import { APP_VERSION, CURRENCIES } from '../domain/defaults';
import { fmtCount } from '../domain/format';
import { dayLabel } from '../domain/format';
import { usePerf, retryBlur } from '../perf/frames';
import { blurHardwareSupported } from '../glass/LiquidGlass';
import { subscribeGlass, tierLabel } from '../glass/diag';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import type { GlassDiag } from '../glass/diag';
import type { CurrencyCode, ThemePref } from '../domain/types';
import { RecurringSection } from './RecurringSection';

export function SettingsScreen({
  onExport, onImport, onWipe, onAddCategory, onEditCategory,
}: {
  onExport: () => void;
  onImport: () => void;
  onWipe: () => void;
  onAddCategory: (kind: 'expense' | 'income') => void;
  onEditCategory: (id: string) => void;
}) {
  const { c, space, type } = useTheme();
  /* للفحص البصري على الويب فقط: ?sound=0 / ?sound=1 يوريك الحالتين */
  const soundOverride = Platform.OS === 'web' && typeof window !== 'undefined'
    ? (() => {
        const q = new URLSearchParams(window.location.search).get('sound');
        return q === '0' ? false : q === '1' ? true : null;
      })()
    : null;
  const { state, updateSettings, setTheme, toggleCategoryArchived, play, storageOk } = useStore();
  const s = state.settings;
  const perf = usePerf();
  const [glass, setGlass] = React.useState<GlassDiag | null>(null);
  const [showPerf, setShowPerf] = React.useState(false);
  const [speechNote, setSpeechNote] = React.useState<string | null>(null);
  const [showPrivacy, setShowPrivacy] = React.useState(false);
  const [speechInfo, setSpeechInfo] = React.useState({
    service: '—', onDevice: '—', arabic: '—', canDownload: false,
  });

  const refreshSpeechInfo = React.useCallback(async () => {
    try {
      const def = ExpoSpeechRecognitionModule.getDefaultRecognitionService?.()?.packageName ?? '';
      const supported = ExpoSpeechRecognitionModule.supportsOnDeviceRecognition();
      const ver = Number(Platform.Version);
      let arabic = 'مش مدعوم قبل أندرويد 13';
      if (ver >= 33) {
        const res = await ExpoSpeechRecognitionModule.getSupportedLocales({});
        const installed = (res?.installedLocales ?? []).some((l: string) => String(l).toLowerCase().startsWith('ar'));
        arabic = installed ? 'متسطّب' : 'مش متسطّب';
      }
      setSpeechInfo({
        service: def || 'مش متاح',
        onDevice: supported ? 'مدعوم' : 'مش مدعوم',
        arabic,
        canDownload: ver >= 33,
      });
    } catch {
      setSpeechInfo({ service: 'مش متاح', onDevice: 'مش معروف', arabic: 'مش معروف', canDownload: false });
    }
  }, []);

  React.useEffect(() => {
    void refreshSpeechInfo();
  }, [refreshSpeechInfo]);
  React.useEffect(() => subscribeGlass(setGlass), []);

  const bytes = JSON.stringify(state).length;
  const currencies = Object.keys(CURRENCIES) as CurrencyCode[];

  const catBlock = (kind: 'expense' | 'income', title: string) => (
    <>
      <Text style={{ color: c.muted, fontSize: type.tiny, fontWeight: '700', marginTop: space.lg, marginBottom: space.xs }}>
        {title}
      </Text>
      {state.categories
        .filter((cat) => cat.kind === kind)
        .map((cat) => {
          const used = state.transactions.filter((t) => t.categoryId === cat.id).length;
          return (
            <View
              key={cat.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                minHeight: 56,
                borderTopWidth: 1,
                borderTopColor: c.line,
              }}
            >
              <Text
                numberOfLines={1}
                style={{
                  flex: 1,
                  color: cat.archived ? c.muted : c.ink,
                  fontSize: type.bodySm,
                  fontWeight: '600',
                  textDecorationLine: cat.archived ? 'line-through' : 'none',
                }}
              >
                {cat.name}
              </Text>
              <View
                style={{
                  paddingHorizontal: 9,
                  paddingVertical: 3,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: c.line,
                  backgroundColor: c.surface2,
                }}
              >
                <Text style={{ color: c.ink2, fontSize: 11, fontWeight: '600' }}>
                  {cat.archived ? 'مؤرشف' : fmtCount(used)}
                </Text>
              </View>
              <Pressable
                onPress={() => onEditCategory(cat.id)}
                accessibilityRole="button"
                accessibilityLabel={`تعديل ${cat.name}`}
                hitSlop={6}
                style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
              >
                <Ionicons name="pencil-outline" size={17} color={c.ink2} />
              </Pressable>
              <Pressable
                onPress={() => toggleCategoryArchived(cat.id)}
                accessibilityRole="button"
                accessibilityLabel={cat.archived ? `إرجاع ${cat.name}` : `أرشفة ${cat.name}`}
                hitSlop={6}
                style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
              >
                <Ionicons
                  name={cat.archived ? 'arrow-undo-outline' : 'trash-outline'}
                  size={17}
                  color={c.ink2}
                />
              </Pressable>
            </View>
          );
        })}
    </>
  );

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: 120 }}>
      <Text style={{ color: c.ink, fontSize: 34, fontWeight: '800', marginTop: 16 }}>الإعدادات</Text>
      <Text style={{ color: c.muted, fontSize: 13, marginTop: 4, marginBottom: 18 }}>
        {`النسخة ${APP_VERSION}`}
      </Text>

      {!storageOk ? (
        <Banner>
          <Text style={{ color: c.danger, fontWeight: '700' }}>مش قادر أحفظ على الجهاز.</Text>
          {'\n'}أي حاجة تضيفها ممكن تضيع لو قفلت التطبيق، فصدّر نسخة دلوقتي.
        </Banner>
      ) : null}

      {/* الصوت */}
      <SectionLabel>الصوت</SectionLabel>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, minHeight: 56 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.ink, fontSize: type.bodySm, fontWeight: '600' }}>أصوات التطبيق</Text>
            <Text style={{ color: c.muted, fontSize: type.tiny, marginTop: 2, lineHeight: 18 }}>
              نغمات قصيرة عند التسجيل والحفظ. مفيش أي صوت بيشتغل لوحده.
            </Text>
          </View>
          <Toggle
            label="أصوات التطبيق"
            value={soundOverride ?? s.sound}
            onChange={(v) => {
              updateSettings({ sound: v });
              if (v) play('save');
            }}
          />
        </View>

        <View style={{ borderTopWidth: 1, borderTopColor: c.line, paddingTop: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Text style={{ color: c.ink, fontSize: type.bodySm, fontWeight: '600' }}>مستوى الصوت</Text>
            <Text style={{ marginStart: 'auto', color: c.ink2, fontSize: type.tiny }}>
              {`${Math.round(s.volume * 100)}%`}
            </Text>
          </View>
          <Slider
            style={{ width: '100%', height: 40 }}
            minimumValue={0}
            maximumValue={1}
            step={0.05}
            value={s.volume}
            disabled={!s.sound}
            minimumTrackTintColor={c.accent}
            maximumTrackTintColor={c.line2}
            thumbTintColor={c.accent}
            onSlidingComplete={(v) => updateSettings({ volume: v })}
            accessibilityLabel="مستوى الصوت"
          />
        </View>

        <Button
          title="جرّب الصوت"
          small
          block
          disabled={!s.sound}
          onPress={() => play('save')}
          style={{ marginTop: space.sm }}
        />
      </Card>

      {/* المظهر */}
      <View style={{ marginTop: space.xxxl }}>
        <SectionLabel top={space.xxxl}>المظهر</SectionLabel>
        <Card>
          <Segmented<ThemePref>
            value={state.theme}
            onChange={(v) => setTheme(v)}
            options={[
              { value: 'auto', label: 'تلقائي' },
              { value: 'light', label: 'فاتح' },
              { value: 'dark', label: 'غامق' },
            ]}
          />
          <Text style={{ color: c.muted, fontSize: type.tiny, marginTop: space.md }}>
            تلقائي معناه يمشي مع إعداد الموبايل.
          </Text>
        </Card>
      </View>

      {/* الحساب */}
      <View style={{ marginTop: space.xxxl }}>
        <SectionLabel top={space.xxxl}>الحساب</SectionLabel>
        <Card>
          <Text style={{ color: c.ink2, fontSize: type.small, fontWeight: '600', marginBottom: space.sm }}>
            العملة
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {currencies.map((code) => (
              <Chip
                key={code}
                label={CURRENCIES[code].name}
                active={s.currency === code}
                onPress={() => updateSettings({ currency: code })}
              />
            ))}
          </View>
          <Text style={{ color: c.muted, fontSize: type.tiny, marginTop: space.md, lineHeight: 20 }}>
            بيغيّر الرمز اللي بيتكتب جنب الأرقام بس. مفيش تحويل عملات، الأرقام زي ما هي.
          </Text>

          <View style={{ height: 1, backgroundColor: c.line, marginVertical: space.lg }} />

          <Text style={{ color: c.ink2, fontSize: type.small, fontWeight: '600', marginBottom: space.sm }}>
            الشهر بيبدأ يوم
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Pressable
              onPress={() => updateSettings({ monthStart: Math.max(1, s.monthStart - 1) })}
              accessibilityLabel="يوم قبل"
              style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name="remove" size={20} color={c.ink2} />
            </Pressable>
            <Text style={{ flex: 1, textAlign: 'center', color: c.ink, fontSize: 22, fontWeight: '700' }}>
              {s.monthStart}
            </Text>
            <Pressable
              onPress={() => updateSettings({ monthStart: Math.min(28, s.monthStart + 1) })}
              accessibilityLabel="يوم بعد"
              style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name="add" size={20} color={c.ink2} />
            </Pressable>
          </View>
          <Text style={{ color: c.muted, fontSize: type.tiny, marginTop: space.sm, lineHeight: 20 }}>
            لو مرتبك بيوصل يوم 25، خليه 25 والعمليات من 25 لـ 24 تتحسب في شهر واحد.
          </Text>
        </Card>
      </View>

      {/* التصنيفات */}
      <View style={{ marginTop: space.xxxl }}>
        <SectionLabel top={space.xxxl}>التصنيفات</SectionLabel>
        <Card plain>
          {catBlock('expense', 'المصروف')}
          {catBlock('income', 'الدخل')}
          <View style={{ flexDirection: 'row', gap: space.sm, marginVertical: space.lg }}>
            <View style={{ flex: 1 }}>
              <Button title="+ تصنيف مصروف" small block onPress={() => onAddCategory('expense')} />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="+ تصنيف دخل" small block onPress={() => onAddCategory('income')} />
            </View>
          </View>
        </Card>
      </View>

      {/* النسخة الاحتياطية */}
      <View style={{ marginTop: space.xxxl }}>
        <SectionLabel top={space.xxxl}>النسخة الاحتياطية</SectionLabel>
        <Card>
          <Text style={{ color: c.muted, fontSize: type.tiny, lineHeight: 22, marginBottom: space.lg }}>
            كل حاجة على الموبايل نفسه. لو غيّرت الجهاز أو مسحت بيانات التطبيق، البيانات تروح.
            صدّر ملف من وقت للتاني واحفظه في مكان آمن. ملف JSON غير مشفّر.
          </Text>
          <Button title="صدّر ملف JSON" variant="primary" block onPress={onExport} />
          <Button title="استورد من ملف" block onPress={onImport} style={{ marginTop: space.sm }} />
          <Text style={{ color: c.muted, fontSize: type.tiny, marginTop: space.md }}>
            {state.lastExportAt
              ? `آخر تصدير: ${dayLabel(state.lastExportAt.slice(0, 10))}`
              : 'لسه مصدّرتش نسخة'}
          </Text>
        </Card>
      </View>

      <RecurringSection />

      <View style={{ marginTop: space.xxxl }}>
        <SectionLabel top={space.xxxl}>الخصوصية</SectionLabel>
        <Card>
          <Text style={{ color: c.muted, fontSize: type.tiny, lineHeight: 22 }}>
            معاملاتك محفوظة داخل التطبيق على الجهاز. الصوت لا يبدأ إلا باختيارك، وقد تستخدم خدمة النظام الإنترنت للتعرّف عليه. راجع التفاصيل قبل استخدام التسجيل الصوتي أو تصدير نسخة.
          </Text>
          <Button
            title={showPrivacy ? 'اخفِ التفاصيل' : 'اعرض تفاصيل الخصوصية'}
            small
            block
            onPress={() => setShowPrivacy((value) => !value)}
            style={{ marginTop: space.md }}
          />
          {showPrivacy ? (
            <View style={{ marginTop: space.md, gap: space.sm }}>
              <Text style={{ color: c.ink2, fontSize: type.tiny, lineHeight: 22 }}>
                • المصروفات والأهداف والإعدادات تُحفظ محليًا؛ لا يوجد حساب أو مزامنة مع خادم لمصاريفي.
              </Text>
              <Text style={{ color: c.ink2, fontSize: type.tiny, lineHeight: 22 }}>
                • التسجيل يبدأ بعد اختيارك. خدمة التعرف التابعة للنظام قد تعالج الصوت على الجهاز أو عبر الإنترنت حسب إعداداتها. يمكنك استخدام الكتابة بدلًا منه.
              </Text>
              <Text style={{ color: c.ink2, fontSize: type.tiny, lineHeight: 22 }}>
                • عند الحاجة للتعرف عبر الإنترنت، يفحص التطبيق الاتصال بطلب إلى clients3.google.com؛ الفحص لا يرسل تسجيلاتك أو معاملاتك.
              </Text>
              <Text style={{ color: c.ink2, fontSize: type.tiny, lineHeight: 22 }}>
                • التذكيرات مجدولة محليًا. النسخة الاحتياطية JSON غير مشفرة وتُحفظ في المكان الذي تختاره. مسح بيانات التطبيق لا يحذف النسخ خارج التطبيق.
              </Text>
              <Text style={{ color: c.muted, fontSize: type.tiny, lineHeight: 21, marginTop: space.xs }}>
                نسخة سياسة الخصوصية ورابط التواصل لازم يتضافوا قبل نشر التطبيق على المتجر.
              </Text>
            </View>
          ) : null}
        </Card>
      </View>

      {/* البيانات */}
      <View style={{ marginTop: space.xxxl }}>
        <SectionLabel top={space.xxxl}>البيانات</SectionLabel>
        <Card plain>
          {[
            ['العمليات', fmtCount(state.transactions.length)],
            ['التصنيفات', fmtCount(state.categories.length)],
            ['حجم البيانات', `${(bytes / 1024).toFixed(1)} KB`],
          ].map(([k, v], i) => (
            <View
              key={k}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                minHeight: 56,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: c.line,
              }}
            >
              <Text style={{ flex: 1, color: c.ink, fontSize: type.bodySm, fontWeight: '600' }}>{k}</Text>
              <Text style={{ color: c.ink, fontSize: type.bodySm, fontWeight: '700', writingDirection: 'ltr' }}>
                {v}
              </Text>
            </View>
          ))}
          <Button
            title="امسح كل البيانات"
            variant="danger"
            block
            onPress={onWipe}
            style={{ marginVertical: space.lg }}
          />
        </Card>
      </View>

      {/* التعرف على الكلام: حالة حقيقية من الجهاز + تنزيل موديل العربي */}
      <View style={{ marginTop: space.xxxl }}>
        <SectionLabel top={space.xxxl}>التعرف على الكلام</SectionLabel>
        <Card>
          <Text style={{ color: c.muted, fontSize: type.tiny, lineHeight: 22, marginBottom: space.lg }}>
            مصاريفي ما بيرفعش تسجيلك لخادم خاص بيه. خدمة التعرف بتاعة النظام ممكن تعالج الصوت على الجهاز أو عبر الإنترنت حسب الجهاز وإعدادات مزوّد الخدمة. على أندرويد 13+ تقدر تنزّل موديل العربي للتعرف على الجهاز نفسه.
          </Text>
          {[
            ['خدمة التعرف', speechInfo.service],
            ['التعرف على الجهاز', speechInfo.onDevice],
            ['موديل العربي متسطّب', speechInfo.arabic],
          ].map(([k, v], i) => (
            <View
              key={k}
              style={{
                flexDirection: 'row', alignItems: 'center', minHeight: 52,
                borderTopWidth: i === 0 ? 0 : 1, borderTopColor: c.line,
              }}
            >
              <Text style={{ flex: 1, color: c.ink, fontSize: type.small, fontWeight: '600' }}>{k}</Text>
              <Text style={{ color: c.ink2, fontSize: type.small, fontWeight: '700' }}>{v}</Text>
            </View>
          ))}
          {speechInfo.canDownload ? (
            <Button
              title="نزّل موديل العربي على الجهاز"
              small
              block
              onPress={async () => {
                try {
                  const r = await ExpoSpeechRecognitionModule.androidTriggerOfflineModelDownload({ locale: 'ar-EG' });
                  setSpeechNote(r?.status === 'download_success' ? 'الموديل اتنزّل' : r?.message || 'بدأ التنزيل');
                  refreshSpeechInfo();
                } catch {
                  setSpeechNote('التنزيل مش متاح على الجهاز ده');
                }
              }}
              style={{ marginTop: space.md }}
            />
          ) : null}
          {speechNote ? (
            <Text style={{ color: c.accent, fontSize: type.tiny, marginTop: space.sm }}>{speechNote}</Text>
          ) : null}
        </Card>
      </View>

      {/* الأداء: القياس اللي التطبيق بيعتمد عليه في قرار البلور */}
      <View style={{ marginTop: space.xxxl }}>
        <SectionLabel top={space.xxxl}>الأداء والدعم</SectionLabel>
        <Card>
          <Pressable
            onPress={() => setShowPerf((value) => !value)}
            accessibilityRole="button"
            accessibilityState={{ expanded: showPerf }}
            style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.sm }}
          >
            <Text style={{ flex: 1, color: c.ink, fontSize: type.bodySm, fontWeight: '700' }}>
              تفاصيل الأداء الفني
            </Text>
            <Ionicons name={showPerf ? 'chevron-up' : 'chevron-down'} size={18} color={c.muted} />
          </Pressable>
          {showPerf ? <>
          <Text style={{ color: c.muted, fontSize: type.tiny, lineHeight: 22, marginBottom: space.lg }}>
            التطبيق بيقيس إيقاع الفريمات بنفسه كل ٦٠ فريم. لو البلور الحقيقي نزّل
            الأداء، بينزل لوحده لسطح ثابت شكله قريب — من غير ما تسأل.
          </Text>
          {[
            ['الفريمات دلوقتي', perf.fps ? `${perf.fps} في التانية` : 'لسه بيقيس'],
            ['أسوأ ٥٪ من الفريمات', perf.p95 ? `${perf.p95} مللي` : '—'],
            ['مسار الزجاج', glass ? tierLabel(glass.tier) : '—'],
            ['شيدر الإزاحة', glass?.liquidOk ? 'اتترجم على الجهاز' : glass?.liquidError ? 'فشل' : '—'],
            ['شيدر الحرف', glass?.rimOk ? 'اتترجم على الجهاز' : glass?.rimError ? 'فشل' : '—'],
            ['بلور النظام', blurHardwareSupported ? 'مدعوم' : `مش مدعوم (أندرويد ${glass?.android ?? '?'} أقل من 12)`],
            ['آخر التقاط للخلفية', glass?.captureOk ? `${glass.captureMs} مللي · ${Math.round((glass.captureBytes ?? 0) / 1024)} كيلو · ${glass.captures} مرة` : glass?.captureFails ? `فشل ${glass.captureFails} مرة` : 'لسه'],
            ['التراجع التلقائي', perf.blurAllowed ? 'البلور شغال' : 'نزل لسطح ثابت'],
          ].map(([k, v], i) => (
            <View
              key={k}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                minHeight: 52,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: c.line,
              }}
            >
              <Text style={{ flex: 1, color: c.ink, fontSize: type.small, fontWeight: '600' }}>{k}</Text>
              <Text style={{ color: c.ink2, fontSize: type.small, fontWeight: '700', writingDirection: 'rtl' }}>{v}</Text>
            </View>
          ))}
          {glass?.liquidError || glass?.rimError ? (
            <Text
              selectable
              style={{
                color: c.danger,
                fontSize: type.tiny,
                lineHeight: 20,
                marginTop: space.md,
                writingDirection: 'ltr',
                textAlign: 'left',
              }}
            >
              {[glass?.liquidError, glass?.rimError].filter(Boolean).join('\n')}
            </Text>
          ) : null}
          {blurHardwareSupported && !perf.blurAllowed ? (
            <Button title="جرّب البلور تاني" small block onPress={() => retryBlur()} style={{ marginTop: space.md }} />
          ) : null}
          </> : null}
        </Card>
      </View>

      <View style={{ marginTop: space.xxxl }}>
        <SectionLabel top={space.xxxl}>عن التطبيق</SectionLabel>
        <Card>
          <Text style={{ color: c.muted, fontSize: type.tiny, lineHeight: 22 }}>
            {`مصاريفي · إصدار ${APP_VERSION}\n`}
            بيحفظ بياناتك على جهازك. التعرف على الكلام بيستخدم خدمة النظام؛ ممكن يشتغل على الجهاز أو يحتاج إنترنت حسب الجهاز وموديل اللغة وإعدادات مزوّد الخدمة. تقدر تكتب بدل الصوت في أي وقت.
          </Text>
        </Card>
      </View>
    </ScrollView>
  );
}
