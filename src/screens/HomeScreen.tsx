import React from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { CatChip, MonthPill, SettingsAvatar } from '../ui';
import { LiquidGlass } from '../glass/LiquidGlass';
import { useBackdrop } from '../glass/backdrop';
import { useStore } from '../store';
import { curSym, fmt, monthLabel } from '../domain/format';
import { periodDays } from '../domain/periodStats';
import { comparePeriodSpend } from '../domain/periodComparison';
import { MonthPicker } from '../components/Chrome';
import { categoryIcon } from '../domain/icons';
import { categoryName, spentByCategory, totals, txsOfPeriod } from '../domain/selectors';
import type { TabId } from '../domain/types';
import { haptic } from '../haptics';

/**
 * الشهر — التصميم المعتمد: مفيش كروت.
 * الهيرو هو أكبر بند في الشهر، تحته الأرقام المساعدة، وبعدين التصنيفات
 * كصفوف على الخلفية نفسها بخط شعري تحتها، وآخر العمليات بدواير بيضا.
 */

function Circle({
  icon, onPress, label, children,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  label: string;
  children?: React.ReactNode;
}) {
  const { c, dark } = useTheme();
  const shot = useBackdrop();
  return (
    <LiquidGlass
      corner={28}
      captureTarget={shot}
      captureKey={`circle:${label}`}
      intensity={26}
      onPress={() => {
        haptic.tick();
        onPress();
      }}
      accessibilityLabel={label}
      tint={dark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,252,0.62)'}
      style={{
        width: 56,
        height: 56,
        shadowColor: '#0B1A14',
        shadowOpacity: dark ? 0 : 0.10,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 5 },
        elevation: 0,
      }}
    >
      <View style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>
        {children ?? (icon ? <Ionicons name={icon} size={22} color={c.ink} /> : null)}
      </View>
    </LiquidGlass>
  );
}

function Stat({ value, unit, label, note }: { value: string; unit?: string; label: string; note?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
        <Text style={{ color: c.ink, fontSize: 21, fontWeight: '800', writingDirection: 'ltr' }}>{value}</Text>
        {unit ? <Text style={{ color: c.muted, fontSize: 12, fontWeight: '600' }}>{unit}</Text> : null}
      </View>
      <Text style={{ color: c.muted, fontSize: 12, marginTop: 4, textAlign: 'center' }}>{label}</Text>
      {note ? (
        <Text style={{ color: c.muted, fontSize: 11.5, marginTop: 1, textAlign: 'center', opacity: 0.85 }}>{note}</Text>
      ) : null}
    </View>
  );
}

export function HomeScreen({
  period, onPrev, onNext, onSelectPeriod, goTo, onVoice, onAddManual,
}: {
  period: string;
  onPrev: () => void;
  onNext: () => void;
  onSelectPeriod?: (p: string) => void;
  goTo: (t: TabId | 'settings') => void;
  onVoice: () => void;
  onAddManual: () => void;
}) {
  const { c, dark } = useTheme();
  const [picking, setPicking] = React.useState(false);
  const { state } = useStore();
  const list = txsOfPeriod(state, period);
  const t = totals(list);
  /* التحويش مبيظهرش في الرئيسية خالص */
  const byCat: Record<string, number> = { ...spentByCategory(state, period) };
  delete byCat['c-tahweesh'];
  const days = periodDays(period, state.settings.monthStart);
  const comparison = comparePeriodSpend(state, period);
  const sym = curSym(state.settings.currency);

  /* التحويش مش مصروف: مش بينافس على الهيرو */
  const ranked = Object.entries(byCat)
    .filter(([cid, v]) => v > 0 && cid !== 'c-tahweesh')
    .sort((a, b) => b[1] - a[1]);
  const spent = ranked.reduce((s, [, v]) => s + v, 0);
  const top = ranked[0];
  const topAmount = top ? top[1] : 1;
  const topPct = spent > 0 && top ? Math.round((top[1] / spent) * 100) : 0;
  const avg = days.elapsed > 0 ? Math.round(spent / days.elapsed) : 0;
  /* نفس أساس الهيرو: التحويش مش مصروف، فمش بيتخصم من الفاضل */
  const left = t.income - spent;
  const recent = list.slice(0, 2);

  return (
    <ScrollView
      style={{ flex: 1 }}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 120, paddingHorizontal: 22 }}
    >
      {/* صف الشهر + الأفاتار */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6 }}>
        <SettingsAvatar />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <MonthPill
          label={monthLabel(period)}
          onPress={() => {
            haptic.tick();
            if (onSelectPeriod) setPicking(true);
            else onPrev();
          }}
        />
        </View>
      </View>

      {onSelectPeriod ? (
        <MonthPicker
          visible={picking}
          period={period}
          onClose={() => setPicking(false)}
          onSelect={(p) => {
            setPicking(false);
            onSelectPeriod(p);
          }}
        />
      ) : null}

      {/* الهيرو: مصروف الشهر، وتحته الدخل */}
      <View style={{ alignItems: 'center', marginTop: 40 }}>
        <Text style={{ color: c.muted, fontSize: 13 }}>صرفت الشهر ده</Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 2 }}>
          <Text
            style={{
              color: c.ink,
              fontSize: 62,
              fontWeight: '800',
              letterSpacing: -1.5,
              lineHeight: 70,
            }}
          >
            {fmt(spent)}
          </Text>
          <Text style={{ color: c.muted, fontSize: 15, fontWeight: '600' }}>{sym}</Text>
        </View>
        <Text style={{ color: c.muted, fontSize: 13, marginTop: 4 }}>
          {`الدخل ${fmt(t.income)} ${sym}`}
        </Text>
      </View>

      {/* الأزرار */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 28 }}>
        <Pressable
          onPress={() => {
            haptic.select();
            onAddManual();
          }}
          accessibilityRole="button"
          accessibilityLabel="سجّل مصروف"
          style={({ pressed }) => ({
            flex: 1,
            height: 56,
            minWidth: 0,
            borderRadius: 999,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            paddingHorizontal: 10,
            overflow: 'hidden',
            backgroundColor: c.accent,
            transform: [{ scale: pressed ? 0.98 : 1 }],
          })}
        >
          <Ionicons name="add" size={18} color={c.onAccent} />
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
            style={{ color: c.onAccent, fontSize: 15, fontWeight: '700', flexShrink: 1, textAlign: 'center' }}
          >
            سجّل مصروف
          </Text>
        </Pressable>
        <Circle icon="mic-outline" label="سجّل بالصوت" onPress={onVoice} />
        <Circle icon="disc-outline" label="التحويش" onPress={() => goTo('goals')} />
        <Circle label="الميزانية" onPress={() => goTo('budget')}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
            {[9, 19, 13].map((h) => (
              <View key={h} style={{ width: 3.5, height: h, borderRadius: 2, backgroundColor: c.ink }} />
            ))}
          </View>
        </Circle>
      </View>

      {/* الأرقام المساعدة */}
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 30 }}>
        <Stat value={fmt(Math.max(0, left))} unit={sym} label={`فاضل من ${fmt(t.income)}`} />
        <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: c.line }} />
        <Stat value={days.left === 0 ? 'آخر يوم' : `${days.left}`} label="باقي أيام" note={`من ${days.total}`} />
        <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: c.line }} />
        <Stat value={fmt(avg)} unit={sym} label="متوسط اليوم" />
      </View>

      {comparison ? (
        <View style={{ alignItems: 'center', marginTop: 24, paddingTop: 14, borderTopWidth: 1, borderTopColor: c.line }}>
          <Text style={{ color: c.muted, fontSize: 12 }}>
            {comparison.comparedDays
              ? 'مقارنة بنفس عدد الأيام من الشهر اللي فات'
              : `مقارنة بـ${monthLabel(comparison.previousPeriod)}`}
          </Text>
          {comparison.previous === 0 ? (
            <Text style={{ color: c.ink2, fontSize: 13, marginTop: 6 }}>
              {comparison.current === 0 ? 'مفيش مصروف للمقارنة لحد دلوقتي' : 'دي أول فترة فيها مصروف مسجّل'}
            </Text>
          ) : (
            <>
              <Text style={{ color: c.ink, fontSize: 15, fontWeight: '700', marginTop: 6 }}>
                {comparison.change === 0
                  ? 'مصروفك زي الفترة المقارنة'
                  : `مصروفك ${comparison.change > 0 ? 'أعلى' : 'أقل'} بـ ${fmt(Math.abs(comparison.change))} ${sym}`}
              </Text>
              <Text style={{ color: c.muted, fontSize: 11.5, marginTop: 3, writingDirection: 'ltr' }}>
                {`${fmt(comparison.current)} / ${fmt(comparison.previous)} ${sym}${comparison.changePercent === null ? '' : ` · ${comparison.changePercent > 0 ? '+' : ''}${comparison.changePercent}%`}`}
              </Text>
            </>
          )}
        </View>
      ) : null}

      {/* وين راحت الفلوس */}
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 40, marginBottom: 6 }}>
        <Text style={{ color: c.ink, fontSize: 16, fontWeight: '700' }}>وين راحت الفلوس</Text>
        <Text style={{ color: c.muted, fontSize: 12.5 }}>
          {top ? `أكبر بند ${categoryName(state, top[0])} · ${fmt(top[1])}` : `المجموع ${fmt(spent)}`}
        </Text>
      </View>
      {ranked.length === 0 && (
        <Text style={{ color: c.muted, fontSize: 13, marginTop: 10 }}>
          لسه مفيش بنود الشهر ده
        </Text>
      )}
      {ranked.slice(0, 4).map(([cid, v], i) => {
        const pct = spent > 0 ? Math.round((v / spent) * 100) : 0;
        return (
          <View
            key={cid}
            style={{
              paddingTop: 7,
              paddingBottom: 4,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                <Text style={{ color: c.ink, fontSize: 15.5, fontWeight: '600' }}>{categoryName(state, cid)}</Text>
                <Text style={{ color: c.muted, fontSize: 12.5, marginRight: 10 }}>{`%${pct}`}</Text>
              </View>
              <Text style={{ color: c.ink, fontSize: 15.5, fontWeight: '700' }}>{fmt(v)}</Text>
            </View>
            <View style={{ height: 2, backgroundColor: c.track, marginTop: 7, flexDirection: 'row', direction: 'rtl' }}>
              <View
                style={{
                  width: `${Math.max(4, Math.round((v / topAmount) * 100))}%`,
                  height: 2,
                  backgroundColor: c.ink,
                }}
              />
            </View>
          </View>
        );
      })}

      {/* آخر العمليات */}
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 34, marginBottom: 4 }}>
        <Text style={{ color: c.ink, fontSize: 16, fontWeight: '700' }}>آخر العمليات</Text>
        <Pressable onPress={() => goTo('tx')} accessibilityRole="button">
          <Text style={{ color: c.muted, fontSize: 12.5 }}>كل العمليات</Text>
        </Pressable>
      </View>
      {recent.length === 0 ? (
        <Text style={{ color: c.muted, fontSize: 13.5, paddingVertical: 18 }}>
          مفيش عمليات في الشهر ده لسه.
        </Text>
      ) : (
        recent.map((tx, i) => (
          <View
            key={tx.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              paddingVertical: 10,
              borderTopWidth: i === 0 ? 0 : 1,
              borderTopColor: c.line,
            }}
          >
            <CatChip categoryId={tx.categoryId} icon={categoryIcon(tx.categoryId)} size={38} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ color: c.ink, fontSize: 15.5, fontWeight: '600' }}>
                {tx.note || categoryName(state, tx.categoryId)}
              </Text>
              <Text numberOfLines={1} style={{ color: c.muted, fontSize: 12, marginTop: 3 }}>
                {`${categoryName(state, tx.categoryId)} · ${tx.date.slice(8, 10)}/${tx.date.slice(5, 7)}`}
              </Text>
            </View>
            <Text
              style={{
                color: c.ink,
                fontSize: 16,
                fontWeight: '700',
                writingDirection: 'ltr',
              }}
            >
              {tx.type === 'income' ? '+' : '−'}{fmt(tx.amount)}
            </Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}
