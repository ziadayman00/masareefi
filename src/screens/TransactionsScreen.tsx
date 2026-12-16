import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useTheme } from '../theme';
import { Button, Card, CatChip, CatDot, Chip, EmptyState, SectionLabel } from '../ui';
import { MonthBar } from '../components/Chrome';
import { useStore } from '../store';
import { curSym, dayLabel, fmt, monthLabel } from '../domain/format';
import { periodRangeLabel, thisPeriod } from '../domain/period';
import { categoryName, totals, txsOfPeriod } from '../domain/selectors';
import { categoryIcon } from '../domain/icons';
import type { Transaction } from '../domain/types';

type Filter = 'all' | 'expense' | 'income';

export function TransactionsScreen({
  period, onPrev, onNext, onEdit, onAdd,
}: {
  period: string;
  onPrev: () => void;
  onNext: () => void;
  onEdit: (id: string) => void;
  onAdd: () => void;
}) {
  const { c, space, type } = useTheme();
  const { state } = useStore();
  const [filter, setFilter] = useState<Filter>('all');

  const list = txsOfPeriod(state, period);
  const t = totals(list);
  const filtered = list.filter((tx) => filter === 'all' || tx.type === filter);
  const isThis = period === thisPeriod(state.settings.monthStart);
  const sub = state.settings.monthStart > 1
    ? `${isThis ? 'الشهر الحالي · ' : ''}${periodRangeLabel(period, state.settings.monthStart)}`
    : isThis ? 'الشهر الحالي' : 'شهر سابق';

  const byDay = new Map<string, Transaction[]>();
  for (const tx of filtered) {
    const arr = byDay.get(tx.date) ?? [];
    arr.push(tx);
    byDay.set(tx.date, arr);
  }
  const days = [...byDay.keys()].sort().reverse();

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xxxl }}>
      <MonthBar label={monthLabel(period)} sub={sub} onPrev={onPrev} onNext={onNext} />

      <View style={{ flexDirection: 'row', gap: space.sm, marginVertical: space.md }}>
        <Chip label="الكل" active={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip label="مصروف" active={filter === 'expense'} onPress={() => setFilter('expense')} />
        <Chip label="دخل" active={filter === 'income'} onPress={() => setFilter('income')} />
      </View>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon="swap-horizontal-outline"
            title={list.length ? 'مفيش عمليات بالفلتر ده' : `مفيش عمليات في ${monthLabel(period)}`}
            body={list.length ? 'جرّب «الكل» أو غيّر الشهر.' : 'أول عملية بتظهر هنا على طول، مصروف أو دخل.'}
            action={{ label: 'أضف عملية', onPress: onAdd }}
          />
        </Card>
      ) : (
        <>
          <Card plain>
            <View style={{ flexDirection: 'row', minHeight: 52, alignItems: 'center' }}>
              <Text style={{ flex: 1, color: c.ink, fontSize: type.bodySm, fontWeight: '600' }}>داخل</Text>
              <Text style={{ color: c.accent, fontSize: type.bodySm, fontWeight: '700', writingDirection: 'ltr' }}>
                +{fmt(t.income)}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', minHeight: 52, alignItems: 'center', borderTopWidth: 1, borderTopColor: c.line }}>
              <Text style={{ flex: 1, color: c.ink, fontSize: type.bodySm, fontWeight: '600' }}>خارج</Text>
              <Text style={{ color: c.ink, fontSize: type.bodySm, fontWeight: '700', writingDirection: 'ltr' }}>
                −{fmt(t.expense)}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', minHeight: 52, alignItems: 'center', borderTopWidth: 1, borderTopColor: c.line }}>
              <Text style={{ flex: 1, color: c.ink, fontSize: type.bodySm, fontWeight: '600' }}>
                {`${filtered.length} ${filtered.length === 1 ? 'عملية' : 'عمليات'}`}
              </Text>
              <Text style={{ color: c.ink, fontSize: type.bodySm, fontWeight: '700', writingDirection: 'ltr' }}>
                {t.net >= 0 ? '+' : '−'}{fmt(Math.abs(t.net))}
              </Text>
            </View>
          </Card>

          <View style={{ marginTop: space.xl }}>
            <Card plain>
              {days.map((day, di) => {
                const dayTxs = byDay.get(day) ?? [];
                const dayIn = dayTxs.filter((x) => x.type === 'income').reduce((s, x) => s + x.amount, 0);
                const dayOut = dayTxs.filter((x) => x.type === 'expense').reduce((s, x) => s + x.amount, 0);
                return (
                  <View key={day}>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'baseline',
                        gap: space.sm,
                        paddingTop: di === 0 ? space.xs : space.lg,
                        paddingBottom: space.xs,
                        borderTopWidth: di === 0 ? 0 : 1,
                        borderTopColor: c.line,
                      }}
                    >
                      <Text style={{ color: c.muted, fontSize: type.tiny, fontWeight: '600' }}>{dayLabel(day)}</Text>
                      <Text style={{ marginStart: 'auto', color: c.muted, fontSize: type.tiny, writingDirection: 'ltr' }}>
                        {dayIn ? `+${fmt(dayIn)}` : ''}
                        {dayIn && dayOut ? ' · ' : ''}
                        {dayOut ? `−${fmt(dayOut)}` : ''}
                      </Text>
                    </View>
                    {dayTxs.map((tx, i) => (
                      <Pressable
                        key={tx.id}
                        onPress={() => onEdit(tx.id)}
                        accessibilityRole="button"
                        style={({ pressed }) => ({
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: space.md,
                          minHeight: 60,
                          borderTopWidth: i === 0 ? 0 : 1,
                          borderTopColor: c.line,
                          opacity: pressed ? 0.7 : 1,
                        })}
                      >
                        <CatChip categoryId={tx.categoryId} icon={categoryIcon(tx.categoryId)} size={34} />
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <CatDot categoryId={tx.categoryId} size={7} />
                            <Text numberOfLines={1} style={{ color: c.ink, fontSize: type.bodySm, fontWeight: '600' }}>
                              {categoryName(state, tx.categoryId)}
                            </Text>
                          </View>
                          {tx.note ? (
                            <Text numberOfLines={1} style={{ color: c.muted, fontSize: type.tiny, marginTop: 2 }}>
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
                      </Pressable>
                    ))}
                  </View>
                );
              })}
            </Card>
          </View>

          <Button title="أضف عملية بالكتابة" block onPress={onAdd} style={{ marginTop: space.md }} />
        </>
      )}
      <Text style={{ color: c.muted, fontSize: type.tiny, textAlign: 'center', marginTop: space.xxl }}>
        {`كل المبالغ بالـ${curSym(state.settings.currency)}`}
      </Text>
    </ScrollView>
  );
}
