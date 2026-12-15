import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { Button, Card, EmptyState, Meter, SectionLabel } from '../ui';
import { MonthBar } from '../components/Chrome';
import { useStore } from '../store';
import { arCount, curSym, fmt, monthLabel } from '../domain/format';
import { periodRangeLabel, thisPeriod } from '../domain/period';
import { categoryName, goalSaved, spentByCategory, totals, txsOfPeriod } from '../domain/selectors';
import type { TabId } from '../domain/types';

/** المبلغ الكبير: رقم + رمز العملة جنبه (الرمز بره النص اللاتيني) */
function Money({
  minor, size = 40, negative, currency,
}: { minor: number; size?: number; negative?: boolean; currency: string }) {
  const { c, type } = useTheme();
  const text = fmt(Math.abs(minor));
  const shrink = text.length >= 14 ? 0.62 : text.length >= 10 ? 0.8 : 1;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' }}>
      <Text
        style={{
          color: negative ? c.danger : c.ink,
          fontSize: size * shrink,
          fontWeight: '700',
          writingDirection: 'ltr',
        }}
      >
        {text}
      </Text>
      <Text style={{ color: c.muted, fontSize: type.small, fontWeight: '600' }}>{currency}</Text>
    </View>
  );
}

export function HomeScreen({
  period, onPrev, onNext, goTo, onVoice, onAddManual,
}: {
  period: string;
  onPrev: () => void;
  onNext: () => void;
  goTo: (t: TabId) => void;
  onVoice: () => void;
  onAddManual: () => void;
}) {
  const { c, space, type } = useTheme();
  const { state } = useStore();
  const list = txsOfPeriod(state, period);
  const t = totals(list);
  const byCat = spentByCategory(state, period);
  const isThis = period === thisPeriod(state.settings.monthStart);
  const sub = state.settings.monthStart > 1
    ? `${isThis ? 'الشهر الحالي · ' : ''}${periodRangeLabel(period, state.settings.monthStart)}`
    : isThis
      ? 'الشهر الحالي'
      : 'شهر سابق';

  /* ---------- أول مرة ---------- */
  if (state.transactions.length === 0) {
    return (
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xxxl }}>
        <Card style={{ marginTop: space.sm }}>
          <EmptyState
            icon="mic-outline"
            title="ابدأ بصوتك"
            body="دوس المايك وقول «مية وعشرين مواصلات». بيتسجل في ثانية، وتقدر تعدّل أي حاجة قبل الحفظ."
            action={{ label: 'سجّل بالصوت', onPress: onVoice }}
            secondary={{ label: 'أو أدخلها بالكتابة', onPress: onAddManual }}
          />
        </Card>

        <View style={{ marginTop: space.xxxl }}>
          <SectionLabel>إزاي بيشتغل</SectionLabel>
          <Card>
            {[
              'دوس المايك وقول المبلغ والتصنيف في نفس الجملة.',
              'راجع الكارت اللي بيطلع، وعدّل أي حاجة سمعها غلط.',
              'دوس «سجّل». الشهر بيتحسب لوحده.',
            ].map((line, i) => (
              <View key={line} style={{ flexDirection: 'row', gap: space.md, marginBottom: i === 2 ? 0 : space.lg }}>
                <View
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: c.line,
                    backgroundColor: c.surface2,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: c.ink2, fontSize: 12, fontWeight: '700' }}>{i + 1}</Text>
                </View>
                <Text style={{ flex: 1, color: c.ink2, fontSize: type.small, lineHeight: 24 }}>{line}</Text>
              </View>
            ))}
          </Card>
        </View>
        <Text style={{ color: c.muted, fontSize: type.tiny, textAlign: 'center', marginTop: space.xxl }}>
          بياناتك على جهازك بس. من «الإعدادات» تصدّر نسخة أو تستوردها.
        </Text>
      </ScrollView>
    );
  }

  const budgets = state.budgets[period] ?? {};
  const budgetCats = Object.keys(budgets).filter(
    (cid) => budgets[cid] > 0 && state.categories.some((x) => x.id === cid && !x.archived),
  );
  const budgetTotal = budgetCats.reduce((s, cid) => s + budgets[cid], 0);
  const spentBudgeted = budgetCats.reduce((s, cid) => s + (byCat[cid] ?? 0), 0);
  const left = budgetTotal - spentBudgeted;
  const over = left < 0;
  const pct = budgetTotal ? Math.min(100, Math.round((spentBudgeted / budgetTotal) * 100)) : 0;
  const unbudgeted = t.expense - spentBudgeted;

  const cats = Object.keys(byCat)
    .map((id) => ({ id, amount: byCat[id] }))
    .sort((a, b) => b.amount - a.amount);
  const shown = cats.slice(0, 4);
  const rest = cats.slice(4).reduce((s, x) => s + x.amount, 0);

  const goals = state.goals.filter((g) => !g.archived);
  const savedTotal = goals.reduce((s, g) => s + goalSaved(state, g.id), 0);
  const targetTotal = goals.reduce((s, g) => s + g.target, 0);
  const goalPct = targetTotal ? Math.min(100, Math.round((savedTotal / targetTotal) * 100)) : 0;

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xxxl }}>
      <MonthBar label={monthLabel(period)} sub={sub} onPrev={onPrev} onNext={onNext} />

      <Card style={{ marginTop: space.md, paddingVertical: space.xxl }}>
        <Text style={{ color: c.muted, fontSize: type.small }}>
          {t.net >= 0 ? 'فاضل من الشهر' : 'صرفت أكتر من اللي دخل'}
        </Text>
        <View style={{ marginTop: space.sm }}>
          <Money minor={t.net} negative={t.net < 0} currency={curSym(state.settings.currency)} />
        </View>
        <View
          style={{
            flexDirection: 'row',
            marginTop: space.xl,
            paddingTop: space.lg,
            borderTopWidth: 1,
            borderTopColor: c.line,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.muted, fontSize: type.tiny }}>داخل</Text>
            <Text style={{ color: c.accent, fontSize: 19, fontWeight: '700', writingDirection: 'ltr', textAlign: 'right' }}>
              {fmt(t.income)}
            </Text>
          </View>
          <View style={{ width: 1, backgroundColor: c.line, marginHorizontal: space.lg }} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.muted, fontSize: type.tiny }}>خارج</Text>
            <Text style={{ color: c.ink, fontSize: 19, fontWeight: '700', writingDirection: 'ltr', textAlign: 'right' }}>
              {fmt(t.expense)}
            </Text>
          </View>
        </View>
      </Card>

      <View style={{ marginTop: space.xxxl }}>
        <SectionLabel
          end={
            budgetTotal > 0 ? (
              <Text style={{ color: c.muted, fontSize: type.tiny, writingDirection: 'ltr' }}>
                {`${fmt(spentBudgeted)} / ${fmt(budgetTotal)}`}
              </Text>
            ) : undefined
          }
        >
          الميزانية
        </SectionLabel>
        {budgetTotal > 0 ? (
          <Card>
            <Meter pct={pct} over={over} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.sm }}>
              <Text style={{ color: c.ink2, fontSize: type.tiny }}>
                {over ? `زيادة ${fmt(-left)} ${curSym(state.settings.currency)}` : `فاضل ${fmt(left)} ${curSym(state.settings.currency)}`}
              </Text>
              <Text style={{ color: c.muted, fontSize: type.tiny }}>{pct}%</Text>
            </View>
            {over ? (
              <View style={{ marginTop: space.lg }}>
                <Text style={{ color: c.danger, fontSize: type.tiny, lineHeight: 20 }}>
                  صرفت أكتر من ميزانية الشهر بـ {fmt(-left)} {curSym(state.settings.currency)}. تقدر تظبط السقوف أو تكمّل وتشوف الشهر الجاي.
                </Text>
              </View>
            ) : null}
            {unbudgeted > 0 ? (
              <Text style={{ color: c.muted, fontSize: type.tiny, marginTop: space.sm, lineHeight: 20 }}>
                فيه {fmt(unbudgeted)} {curSym(state.settings.currency)} في تصنيفات من غير ميزانية، مش محسوبين فوق.
              </Text>
            ) : null}
            <Button
              title="تعديل الميزانية"
              variant="quiet"
              small
              block
              onPress={() => goTo('budget')}
              style={{ marginTop: space.lg }}
            />
          </Card>
        ) : (
          <Card>
            <Text style={{ color: c.muted, fontSize: type.tiny, lineHeight: 22, marginBottom: space.lg }}>
              لسه مفيش سقف للشهر ده. حدد سقف لكل تصنيف وتشوف فاضل منه إيه أول بأول.
            </Text>
            <Button title="حدد ميزانية الشهر" variant="quiet" small block onPress={() => goTo('budget')} />
          </Card>
        )}
      </View>

      {shown.length > 0 ? (
        <View style={{ marginTop: space.xxxl }}>
          <SectionLabel>وين راحت الفلوس</SectionLabel>
          <Card plain>
            {shown.map((cat, i) => {
              const p = Math.round((cat.amount / (t.expense || 1)) * 100);
              const opacities = [1, 0.74, 0.56, 0.42];
              return (
                <View
                  key={cat.id}
                  style={{
                    paddingVertical: space.md,
                    borderTopWidth: i === 0 ? 0 : 1,
                    borderTopColor: c.line,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.md }}>
                    <Text numberOfLines={1} style={{ flex: 1, color: c.ink, fontSize: type.bodySm, fontWeight: '600' }}>
                      {categoryName(state, cat.id)}
                    </Text>
                    <Text style={{ color: c.ink, fontSize: 14.5, fontWeight: '600', writingDirection: 'ltr' }}>
                      {fmt(cat.amount)}
                    </Text>
                    <Text style={{ color: c.muted, fontSize: type.tiny, width: 34, textAlign: 'left' }}>{p}%</Text>
                  </View>
                  <View style={{ height: 6, borderRadius: 999, backgroundColor: c.line, marginTop: space.sm, overflow: 'hidden' }}>
                    <View
                      style={{
                        width: `${Math.max(2, Math.min(100, p))}%`,
                        height: '100%',
                        backgroundColor: c.accent,
                        opacity: opacities[i] ?? 0.4,
                      }}
                    />
                  </View>
                </View>
              );
            })}
            {rest > 0 ? (
              <View style={{ flexDirection: 'row', paddingVertical: space.md, borderTopWidth: 1, borderTopColor: c.line }}>
                <Text style={{ flex: 1, color: c.muted, fontSize: type.bodySm }}>تصنيفات تانية</Text>
                <Text style={{ color: c.ink, fontSize: 14.5, fontWeight: '600', writingDirection: 'ltr' }}>{fmt(rest)}</Text>
              </View>
            ) : null}
          </Card>
        </View>
      ) : null}

      {goals.length > 0 ? (
        <View style={{ marginTop: space.xxxl }}>
          <SectionLabel
            end={
              <Text style={{ color: c.muted, fontSize: type.tiny, writingDirection: 'ltr' }}>
                {`${fmt(savedTotal)} / ${fmt(targetTotal)}`}
              </Text>
            }
          >
            التحويش
          </SectionLabel>
          <Card>
            <Meter pct={goalPct} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.sm }}>
              <Text style={{ color: c.ink2, fontSize: type.tiny }}>
                {arCount(goals.length, 'هدف واحد', 'هدفين', 'أهداف')}
              </Text>
              <Text style={{ color: c.muted, fontSize: type.tiny }}>{goalPct}%</Text>
            </View>
            <Button title="افتح التحويش" variant="quiet" small block onPress={() => goTo('goals')} style={{ marginTop: space.lg }} />
          </Card>
        </View>
      ) : null}

      {list.length > 0 ? (
        <View style={{ marginTop: space.xxxl }}>
          <SectionLabel>آخر العمليات</SectionLabel>
          <Card plain>
            {list.slice(0, 3).map((tx, i) => (
              <View
                key={tx.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.md,
                  minHeight: 60,
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderTopColor: c.line,
                }}
              >
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={1} style={{ color: c.ink, fontSize: type.bodySm, fontWeight: '600' }}>
                    {categoryName(state, tx.categoryId)}
                  </Text>
                  {tx.note ? (
                    <Text numberOfLines={1} style={{ color: c.muted, fontSize: type.tiny, marginTop: 1 }}>
                      {tx.note}
                    </Text>
                  ) : null}
                </View>
                <Text
                  style={{
                    color: tx.type === 'income' ? c.accent : c.ink,
                    fontSize: type.bodySm,
                    fontWeight: '700',
                    writingDirection: 'ltr',
                  }}
                >
                  {tx.type === 'income' ? '+' : '−'}{fmt(tx.amount)}
                </Text>
              </View>
            ))}
          </Card>
          <Button title="كل العمليات" variant="quiet" block onPress={() => goTo('tx')} style={{ marginTop: space.sm }} />
        </View>
      ) : null}
    </ScrollView>
  );
}
