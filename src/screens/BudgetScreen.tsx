import React from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useTheme } from '../theme';
import { MonthBar } from '../components/Chrome';
import { categoryIcon } from '../domain/icons';
import { useStore } from '../store';
import { curSym, fmt, fmtInput, monthLabel, toMinor } from '../domain/format';
import { periodRangeLabel, shiftMonth, thisPeriod } from '../domain/period';
import { activeCategories, spentByCategory } from '../domain/selectors';
import { Ionicons } from '@expo/vector-icons';
import { haptic } from '../haptics';

/**
 * الميزانية — نفس لغة الرئيسية: مفيش كروت ولا حدود.
 * رقم كبير، شرطة رفيعة، وصفوف التصنيفات بشعر واحد بينها.
 */
export function BudgetScreen({
  period, onPrev, onNext, onSelectPeriod,
}: { period: string; onPrev: () => void; onNext: () => void; onSelectPeriod?: (p: string) => void }) {
  const { c, dark } = useTheme();
  const { state, setBudget, copyBudget, play } = useStore();
  /* السقف بيتعرض منسّق وهو مش متعدّل، ورقم خام وهو متعدّل */
  const [editingCap, setEditingCap] = React.useState<string | null>(null);
  const budgets = state.budgets[period] ?? {};
  const byCat = spentByCategory(state, period);
  const cats = activeCategories(state, 'expense');
  const sym = curSym(state.settings.currency);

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
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 120, paddingHorizontal: 22 }}
    >
      <MonthBar
        label={monthLabel(period)} title="الميزانية" sub={sub}
        onPrev={onPrev} onNext={onNext} period={period} onSelect={onSelectPeriod}
      />

      {/* الرقم الكبير: فاضل من الميزانية */}
      <View style={{ alignItems: 'center', marginTop: 34 }}>
        <Text style={{ color: c.muted, fontSize: 13 }}>
          {budgetTotal > 0 ? (over ? 'زيادة عن الميزانية' : 'فاضل من الميزانية') : 'مفيش سقوف لسه'}
        </Text>
        {budgetTotal > 0 ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 2 }}>
              <Text style={{ color: c.muted, fontSize: 15, fontWeight: '600' }}>{sym}</Text>
              <Text
                style={{
                  color: c.ink,
                  fontSize: 62,
                  fontWeight: '800',
                  letterSpacing: -1.5,
                  lineHeight: 70,
                }}
              >
                {fmt(Math.abs(left))}
              </Text>
            </View>
            <View style={{ height: 2, alignSelf: 'stretch', backgroundColor: c.track, marginTop: 22, overflow: 'hidden' }}>
              <View style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: `${Math.max(2, pct)}%`, backgroundColor: c.ink }} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch', marginTop: 8 }}>
              <Text style={{ color: c.muted, fontSize: 12.5, writingDirection: 'ltr' }}>
                {`${fmt(spentBudgeted)} / ${fmt(budgetTotal)}`}
              </Text>
              <Text style={{ color: c.ink, fontSize: 12.5, fontWeight: '700' }}>{`%${pct}`}</Text>
            </View>
          </>
        ) : (
          <Text style={{ color: c.muted, fontSize: 13.5, textAlign: 'center', marginTop: 10, lineHeight: 22 }}>
            {'اكتب سقف لكل تصنيف تحت. الأرقام بتتحفظ لوحدها،\nوكل شهر ميزانيته لوحده.'}
          </Text>
        )}
      </View>

      {/* السقف لكل تصنيف */}
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 44, marginBottom: 6 }}>
        <Text style={{ color: c.ink, fontSize: 16, fontWeight: '700' }}>السقف لكل تصنيف</Text>
        <Text style={{ color: c.muted, fontSize: 12.5 }}>{`${cats.length} تصنيف`}</Text>
      </View>

      {cats.map((cat) => {
        const cap = budgets[cat.id] ?? 0;
        const spent = byCat[cat.id] ?? 0;
        const p = cap ? Math.min(100, Math.round((spent / cap) * 100)) : 0;
        const isOver = cap > 0 && spent > cap;
        return (
          <View key={cat.id} style={{ paddingTop: 16, paddingBottom: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 999,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: dark ? 'rgba(255,255,255,0.08)' : '#FFFFFF',
                  shadowColor: '#0B1A14',
                  shadowOpacity: dark ? 0 : 0.06,
                  shadowRadius: 10,
                  shadowOffset: { width: 0, height: 4 },
                  elevation: dark ? 0 : 2,
                }}
              >
                <Ionicons name={categoryIcon(cat.id) as keyof typeof Ionicons.glyphMap} size={19} color={c.ink2} />
              </View>
              <Text numberOfLines={1} style={{ flex: 1, color: c.ink, fontSize: 15.5, fontWeight: '600' }}>
                {cat.name}
              </Text>
              <TextInput
                key={`${cat.id}-${cap}-${editingCap === cat.id ? 'e' : 'r'}`}
                defaultValue={cap ? (editingCap === cat.id ? fmtInput(cap) : fmt(cap)) : ''}
                onFocus={() => setEditingCap(cat.id)}
                placeholder="حدد"
                placeholderTextColor={c.muted}
                keyboardType="decimal-pad"
                returnKeyType="done"
                accessibilityLabel={`ميزانية ${cat.name}`}
                onEndEditing={(e) => {
                  const minor = toMinor(e.nativeEvent.text);
                  setBudget(period, cat.id, minor ?? 0);
                  setEditingCap(null);
                  haptic.select();
                }}
                style={{
                  width: 96,
                  textAlign: 'left',
                  color: cap > 0 ? c.ink : c.muted,
                  fontSize: 15.5,
                  fontWeight: cap > 0 ? '700' : '500',
                  writingDirection: 'ltr',
                  padding: 0,
                }}
              />
            </View>
            {cap > 0 ? (
              <>
                <View style={{ height: 2, backgroundColor: c.track, marginTop: 12, overflow: 'hidden' }}>
                  <View
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 0,
                      bottom: 0,
                      width: `${p}%`,
                      backgroundColor: isOver ? c.danger : c.ink,
                    }}
                  />
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
                  <Text style={{ color: c.muted, fontSize: 12, writingDirection: 'ltr' }}>{`صرفت ${fmt(spent)}`}</Text>
                  <Text
                    style={{
                      color: isOver ? c.danger : c.muted,
                      fontSize: 12,
                      fontWeight: isOver ? '700' : '400',
                      writingDirection: 'ltr',
                    }}
                  >
                    {isOver ? `زيادة ${fmt(spent - cap)}` : `فاضل ${fmt(cap - spent)}`}
                  </Text>
                </View>
              </>
            ) : (
              <Text style={{ color: c.muted, fontSize: 12, marginTop: 8, writingDirection: 'ltr' }}>
                {`صرفت ${fmt(spent)}`}
              </Text>
            )}
          </View>
        );
      })}

      {canCopy ? (
        <Pressable
          onPress={() => {
            copyBudget(period, prevPeriod);
            play('save');
          }}
          accessibilityRole="button"
          style={({ pressed }) => ({
            alignSelf: 'center',
            marginTop: 26,
            paddingVertical: 10,
            paddingHorizontal: 18,
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Text style={{ color: c.ink, fontSize: 14, fontWeight: '700' }}>
            {`انسخ ميزانية ${monthLabel(prevPeriod)}`}
          </Text>
        </Pressable>
      ) : null}

      <Text style={{ color: c.muted, fontSize: 11.5, textAlign: 'center', marginTop: 26 }}>
        الميزانية لكل شهر لوحدها، مش بتتكرر لوحدها.
      </Text>
    </ScrollView>
  );
}
