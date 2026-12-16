import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useTheme } from '../theme';
import { Button, Card, CatChip, HeroCard, Input, Meter, SectionLabel } from '../ui';
import { MonthBar } from '../components/Chrome';
import { categoryIcon } from '../domain/icons';
import { useStore } from '../store';
import { curSym, fmt, fmtInput, monthLabel, toMinor } from '../domain/format';
import { periodRangeLabel, shiftMonth, thisPeriod } from '../domain/period';
import { activeCategories, spentByCategory } from '../domain/selectors';

export function BudgetScreen({
  period, onPrev, onNext,
}: { period: string; onPrev: () => void; onNext: () => void }) {
  const { c, space, type, cat: catColor } = useTheme();
  const { state, setBudget, copyBudget, play } = useStore();
  const budgets = state.budgets[period] ?? {};
  const byCat = spentByCategory(state, period);
  const cats = activeCategories(state, 'expense');

  const budgetTotal = cats.reduce((s, cat) => s + (budgets[cat.id] > 0 ? budgets[cat.id] : 0), 0);
  const spentBudgeted = cats.reduce(
    (s, cat) => s + (budgets[cat.id] > 0 ? byCat[cat.id] ?? 0 : 0),
    0,
  );
  const left = budgetTotal - spentBudgeted;
  const over = left < 0;
  const pct = budgetTotal ? Math.min(100, Math.round((spentBudgeted / budgetTotal) * 100)) : 0;

  const isThis = period === thisPeriod(state.settings.monthStart);
  const sub = state.settings.monthStart > 1
    ? `${isThis ? 'الشهر الحالي · ' : ''}${periodRangeLabel(period, state.settings.monthStart)}`
    : isThis ? 'الشهر الحالي' : 'شهر سابق';

  const prevPeriod = shiftMonth(period, -1);
  const canCopy = Object.keys(state.budgets[prevPeriod] ?? {}).length > 0;

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xxxl }}>
      <MonthBar label={monthLabel(period)} title="الميزانية" sub={sub} onPrev={onPrev} onNext={onNext} />

      <HeroCard style={{ marginTop: space.md }}>
        {budgetTotal > 0 ? (
          <>
            <Text style={{ color: c.heroInkDim, fontSize: type.small }}>
              {over ? 'زيادة عن الميزانية' : 'فاضل من الميزانية'}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: space.xs }}>
              <Text
                style={{
                  color: c.heroInk,
                  fontSize: 38,
                  fontWeight: '700',
                  writingDirection: 'ltr',
                }}
              >
                {fmt(Math.abs(left))}
              </Text>
              <Text style={{ color: c.heroInkDim, fontSize: type.small, fontWeight: '600' }}>
                {curSym(state.settings.currency)}
              </Text>
            </View>
            <View
              style={{
                height: 8,
                borderRadius: 999,
                backgroundColor: 'rgba(255,255,255,0.22)',
                overflow: 'hidden',
                marginTop: space.lg,
              }}
            >
              <View
                style={{
                  width: `${Math.max(2, pct)}%`,
                  height: '100%',
                  borderRadius: 999,
                  backgroundColor: c.heroInk,
                }}
              />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.sm }}>
              <Text style={{ color: c.heroInkDim, fontSize: type.tiny, writingDirection: 'ltr' }}>
                {`${fmt(spentBudgeted)} / ${fmt(budgetTotal)}`}
              </Text>
              <Text style={{ color: c.heroInk, fontSize: type.tiny, fontWeight: '700' }}>{pct}%</Text>
            </View>
          </>
        ) : (
          <>
            <Text style={{ color: c.heroInkDim, fontSize: type.small }}>{`ميزانية ${monthLabel(period)}`}</Text>
            <Text style={{ color: c.heroInk, fontSize: 26, fontWeight: '700', marginTop: space.sm }}>
              مفيش سقوف لسه
            </Text>
            <Text style={{ color: c.heroInkDim, fontSize: type.tiny, marginTop: space.md, lineHeight: 22 }}>
              اكتب سقف لكل تصنيف تحت. الأرقام بتتحفظ لوحدها، وكل شهر ميزانيته لوحده.
            </Text>
          </>
        )}
      </HeroCard>

      <View style={{ marginTop: space.xxxl }}>
        <SectionLabel>السقف لكل تصنيف</SectionLabel>
        <Card plain>
          {cats.map((cat, i) => {
            const cap = budgets[cat.id] ?? 0;
            const spent = byCat[cat.id] ?? 0;
            const p = cap ? Math.min(100, Math.round((spent / cap) * 100)) : 0;
            const isOver = cap > 0 && spent > cap;
            return (
              <View
                key={cat.id}
                style={{
                  paddingVertical: space.md,
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderTopColor: c.line,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                  <CatChip categoryId={cat.id} icon={categoryIcon(cat.id)} size={34} />
                  <Text numberOfLines={1} style={{ flex: 1, color: c.ink, fontSize: type.bodySm, fontWeight: '600' }}>
                    {cat.name}
                  </Text>
                  <Input
                    defaultValue={cap ? fmtInput(cap) : ''}
                    placeholder="بدون"
                    keyboardType="decimal-pad"
                    returnKeyType="done"
                    style={{ width: 104, textAlign: 'center', writingDirection: 'ltr', fontWeight: '700' }}
                    onEndEditing={(e) => {
                      const minor = toMinor(e.nativeEvent.text);
                      setBudget(period, cat.id, minor ?? 0);
                    }}
                    accessibilityLabel={`ميزانية ${cat.name}`}
                  />
                </View>
                {cap > 0 ? (
                  <>
                    <Meter pct={p} over={isOver} thin color={catColor(cat.id)} />
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.sm }}>
                      <Text style={{ color: c.muted, fontSize: type.tiny, writingDirection: 'ltr' }}>
                        {`صرفت ${fmt(spent)}`}
                      </Text>
                      <Text
                        style={{
                          color: isOver ? c.danger : c.muted,
                          fontSize: type.tiny,
                          fontWeight: isOver ? '700' : '400',
                          writingDirection: 'ltr',
                        }}
                      >
                        {isOver ? `زيادة ${fmt(spent - cap)}` : `فاضل ${fmt(cap - spent)}`}
                      </Text>
                    </View>
                  </>
                ) : (
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.sm }}>
                    <Text style={{ color: c.muted, fontSize: type.tiny, writingDirection: 'ltr' }}>
                      {`صرفت ${fmt(spent)}`}
                    </Text>
                    <Text style={{ color: c.muted, fontSize: type.tiny }}>من غير سقف</Text>
                  </View>
                )}
              </View>
            );
          })}
        </Card>
      </View>

      {canCopy ? (
        <Button
          title={`انسخ ميزانية ${monthLabel(prevPeriod)}`}
          block
          onPress={() => {
            copyBudget(period, prevPeriod);
            play('save');
          }}
          style={{ marginTop: space.md }}
        />
      ) : null}

      <Text style={{ color: c.muted, fontSize: type.tiny, textAlign: 'center', marginTop: space.xxl }}>
        الميزانية لكل شهر لوحدها، مش بتتكرر لوحدها.
      </Text>
    </ScrollView>
  );
}
