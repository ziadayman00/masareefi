import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { AvatarBubble, CatChip, MonthPill } from '../ui';
import { useStore } from '../store';
import { dayLabel, fmt, monthLabel } from '../domain/format';
import { categoryIcon } from '../domain/icons';
import { categoryName, totals, txsOfPeriod } from '../domain/selectors';
import type { Transaction } from '../domain/types';
import { haptic } from '../haptics';
import { MonthPicker } from '../components/Chrome';

/**
 * العمليات — التصميم المعتمد: عنوان كبير، تلات أرقام، وبعدين الأيام.
 * مفيش خطوط بين الصفوف، ومفيش كروت: الصفوف عايمة على الخلفية.
 */

export function TransactionsScreen({
  period, onPrev, onNext, onSelectPeriod, onEdit, onSettings,
}: {
  period: string;
  onPrev: () => void;
  onNext: () => void;
  onSelectPeriod?: (p: string) => void;
  onEdit: (id: string) => void;
  onAdd?: () => void;
  onSettings?: () => void;
}) {
  const { c, dark } = useTheme();
  const [picking, setPicking] = React.useState(false);
  const { state } = useStore();
  const list = txsOfPeriod(state, period);
  const t = totals(list);

  const byDay = new Map<string, Transaction[]>();
  for (const tx of list) {
    const arr = byDay.get(tx.date) ?? [];
    arr.push(tx);
    byDay.set(tx.date, arr);
  }
  const days = [...byDay.keys()].sort().reverse();

  const Stat = ({ value, label }: { value: string; label: string }) => (
    <View style={{ flex: 1 }}>
      <Text style={{ color: c.ink, fontSize: 22, fontWeight: '800', writingDirection: 'ltr' }}>{value}</Text>
      <Text style={{ color: c.muted, fontSize: 12, marginTop: 3 }}>{label}</Text>
    </View>
  );

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120, paddingHorizontal: 22 }}>
      {/* صف الشهر + الأفاتار */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 6 }}>
        <MonthPill
          label={monthLabel(period)}
          onPress={() => {
            haptic.tick();
            if (onSelectPeriod) setPicking(true);
            else onPrev();
          }}
        />
        <View style={{ marginStart: 'auto' }}>
          <Pressable
            onPress={onSettings}
            accessibilityRole="button"
            accessibilityLabel="الإعدادات"
            hitSlop={12}
            style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
          >
            <AvatarBubble />
          </Pressable>
        </View>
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

      <View style={{ flexDirection: 'row', marginTop: 26 }}>
        <Stat value={`+${fmt(t.income)}`} label="داخل" />
        <Stat value={`−${fmt(t.expense)}`} label="خارج" />
        <Stat value={`${t.income - t.expense >= 0 ? '+' : '−'}${fmt(Math.abs(t.income - t.expense))}`} label="الصافي" />
      </View>

      {days.length === 0 ? (
        <Text style={{ color: c.muted, fontSize: 13.5, paddingVertical: 40, textAlign: 'center' }}>
          {`مفيش عمليات في ${monthLabel(period)}`}
        </Text>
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
