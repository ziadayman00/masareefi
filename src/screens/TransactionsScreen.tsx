import React from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { CatChip, EmptyState, MonthPill, Segmented, SettingsAvatar } from '../ui';
import { useStore } from '../store';
import { curSym, dayLabel, fmt, fmtCount, monthLabel } from '../domain/format';
import { normalizeAr } from '../domain/parse';
import { categoryIcon } from '../domain/icons';
import { categoryName, totals, txsOfPeriod } from '../domain/selectors';
import type { Transaction } from '../domain/types';
import { haptic } from '../haptics';
import { MonthPicker } from '../components/Chrome';

/**
 * العمليات: ملخص الشهر، بحث وفلترة سريعة، ثم العمليات مرتبة حسب اليوم.
 * الصفوف تفضل عايمة على الخلفية عشان تلتزم بلغة التصميم.
 */

export function TransactionsScreen({
  period, onPrev, onNext, onSelectPeriod, onEdit, onAdd,
}: {
  period: string;
  onPrev: () => void;
  onNext: () => void;
  onSelectPeriod?: (p: string) => void;
  onEdit: (id: string) => void;
  onAdd: () => void;
}) {
  const { c, dark } = useTheme();
  const [picking, setPicking] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [filter, setFilter] = React.useState<'all' | 'expense' | 'income'>('all');
  const { state } = useStore();
  const list = txsOfPeriod(state, period);
  const t = totals(list);
  const sym = curSym(state.settings.currency);
  const cleanQuery = normalizeAr(query);
  const compactQuery = cleanQuery.replace(/[\s,.]/g, '');
  const visible = list.filter((tx) => {
    if (filter !== 'all' && tx.type !== filter) return false;
    if (!cleanQuery) return true;
    const category = categoryName(state, tx.categoryId);
    const haystack = normalizeAr(`${tx.note} ${category} ${tx.date} ${dayLabel(tx.date)} ${fmt(tx.amount)}`);
    if (haystack.includes(cleanQuery)) return true;
    return /\d/.test(cleanQuery) && haystack.replace(/[\s,.]/g, '').includes(compactQuery);
  });

  const byDay = new Map<string, Transaction[]>();
  for (const tx of visible) {
    const arr = byDay.get(tx.date) ?? [];
    arr.push(tx);
    byDay.set(tx.date, arr);
  }
  const days = [...byDay.keys()].sort().reverse();

  const Stat = ({ value, unit, label }: { value: string; unit: string; label: string }) => (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
        <Text style={{ color: c.ink, fontSize: 21, fontWeight: '800', writingDirection: 'ltr' }}>{value}</Text>
        <Text style={{ color: c.muted, fontSize: 10, fontWeight: '600' }}>{unit}</Text>
      </View>
      <Text style={{ color: c.muted, fontSize: 12, marginTop: 3 }}>{label}</Text>
    </View>
  );

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120, paddingHorizontal: 22 }}>
      {/* صف الشهر + الأفاتار */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6 }}>
        <SettingsAvatar />
        <MonthPill
          label={monthLabel(period)}
          onPress={() => {
            haptic.tick();
            if (onSelectPeriod) setPicking(true);
            else onPrev();
          }}
        />
      </View>

      <Text style={{ color: c.ink, fontSize: 34, fontWeight: '800', marginTop: 26 }}>العمليات</Text>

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

      <Text style={{ color: c.muted, fontSize: 12.5, fontWeight: '600', marginTop: 24, marginBottom: 8 }}>
        ملخص الشهر
      </Text>
      <View style={{ flexDirection: 'row' }}>
        <Stat value={`+${fmt(t.income)}`} unit={sym} label="داخل" />
        <Stat value={`−${fmt(t.expense)}`} unit={sym} label="خارج" />
        <Stat value={`${t.income - t.expense >= 0 ? '+' : '−'}${fmt(Math.abs(t.income - t.expense))}`} unit={sym} label="الصافي" />
      </View>

      <View
        style={{
          minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 10,
          marginTop: 26, paddingHorizontal: 14, borderRadius: 16,
          borderWidth: 1, borderColor: c.line, backgroundColor: dark ? c.surface2 : 'rgba(255,255,255,0.7)',
        }}
      >
        <Ionicons name="search-outline" size={19} color={c.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="دور على ملاحظة، تصنيف، أو مبلغ"
          placeholderTextColor={c.muted}
          accessibilityLabel="ابحث في العمليات"
          returnKeyType="search"
          style={{ flex: 1, minWidth: 0, paddingVertical: 10, color: c.ink, fontSize: 14, textAlign: 'right' }}
        />
        {query ? (
          <Pressable
            onPress={() => setQuery('')}
            accessibilityRole="button"
            accessibilityLabel="امسح البحث"
            hitSlop={8}
          >
            <Ionicons name="close-circle" size={19} color={c.muted} />
          </Pressable>
        ) : null}
      </View>

      <View style={{ marginTop: 12 }}>
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all' as const, label: 'الكل' },
            { value: 'expense' as const, label: 'مصروف' },
            { value: 'income' as const, label: 'دخل' },
          ]}
        />
      </View>
      <Text style={{ color: c.muted, fontSize: 12, textAlign: 'right', marginTop: 10 }}>
        {cleanQuery || filter !== 'all'
          ? `${fmtCount(visible.length)} من ${fmtCount(list.length)} عملية`
          : `${fmtCount(list.length)} عملية في ${monthLabel(period)}`}
      </Text>

      {days.length === 0 ? (
        list.length === 0 ? (
          <EmptyState
            icon="receipt-outline"
            title={`مفيش عمليات في ${monthLabel(period)}`}
            body="سجّل أول مصروف أو دخل، وهتلاقي ملخص الشهر هنا."
            action={{ label: 'سجّل عملية', onPress: onAdd }}
          />
        ) : (
          <EmptyState
            icon="search-outline"
            title="ملقيناش عمليات"
            body="جرّب كلمة أو مبلغ تاني، أو غيّر اختيار المصروف والدخل."
            action={{ label: 'امسح البحث', onPress: () => { setQuery(''); setFilter('all'); } }}
          />
        )
      ) : (
        days.map((day) => (
          <View key={day} style={{ marginTop: 34 }}>
            <Text style={{ color: c.muted, fontSize: 12.5, textAlign: 'right' }}>{dayLabel(day)}</Text>
            {(byDay.get(day) ?? []).map((tx) => (
              <Pressable
                key={tx.id}
                onPress={() => {
                  haptic.select();
                  onEdit(tx.id);
                }}
                accessibilityRole="button"
                accessibilityLabel={`${tx.note || categoryName(state, tx.categoryId)} ${fmt(tx.amount)}`}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  paddingVertical: 10,
                  opacity: pressed ? 0.65 : 1,
                })}
              >
                <CatChip categoryId={tx.categoryId} icon={categoryIcon(tx.categoryId)} size={38} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={1} style={{ color: c.ink, fontSize: 15.5, fontWeight: '600' }}>
                    {tx.note || categoryName(state, tx.categoryId)}
                  </Text>
                  <Text numberOfLines={1} style={{ color: c.muted, fontSize: 12, marginTop: 3 }}>
                    {categoryName(state, tx.categoryId)}
                  </Text>
                </View>
                <Text style={{ color: c.ink, fontSize: 16, fontWeight: '600', writingDirection: 'ltr' }}>
                  {tx.type === 'income' ? '+' : '−'}{fmt(tx.amount)}
                </Text>
              </Pressable>
            ))}
          </View>
        ))
      )}
    </ScrollView>
  );
}
