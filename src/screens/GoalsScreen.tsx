import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useTheme } from '../theme';
import { Button, Card, EmptyState, HeroCard, Meter, SectionLabel } from '../ui';
import { useStore } from '../store';
import { arCount, curSym, fmt } from '../domain/format';
import { goalSaved } from '../domain/selectors';

export function GoalsScreen({
  onAdd, onEdit, onDeposit,
}: {
  onAdd: () => void;
  onEdit: (id: string) => void;
  onDeposit: (id: string) => void;
}) {
  const { c, space, type, cat } = useTheme();
  const { state } = useStore();
  const goals = state.goals.filter((g) => !g.archived);
  const savedTotal = goals.reduce((s, g) => s + goalSaved(state, g.id), 0);
  const targetTotal = goals.reduce((s, g) => s + g.target, 0);

  if (goals.length === 0) {
    return (
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xxxl }}>
        <Card style={{ marginTop: space.sm }}>
          <EmptyState
            icon="ellipse-outline"
            title="مفيش هدف لسه"
            body="حط هدف (لابتوب، سفر، احتياطي) وزوّد فيه لما تقدر. كل مبلغ بيتسجل مصروف تحويش، فبيبان في حسابات الشهر."
            action={{ label: 'اعمل هدف', onPress: onAdd }}
          />
        </Card>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xxxl }}>
      <HeroCard style={{ marginTop: space.sm }}>
        <Text style={{ color: c.heroInkDim, fontSize: type.small }}>
          {`محوّش في ${arCount(goals.length, 'هدف واحد', 'هدفين', 'أهداف')}`}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: space.xs }}>
          <Text style={{ color: c.heroInk, fontSize: 38, fontWeight: '700', writingDirection: 'ltr' }}>
            {fmt(savedTotal)}
          </Text>
          <Text style={{ color: c.heroInkDim, fontSize: type.small, fontWeight: '600' }}>
            {curSym(state.settings.currency)}
          </Text>
        </View>
        {targetTotal > 0 ? (
          <Text style={{ color: c.heroInkDim, fontSize: type.tiny, marginTop: space.sm }}>
            {`من ${fmt(targetTotal)} ${curSym(state.settings.currency)} مستهدفة`}
          </Text>
        ) : null}
      </HeroCard>

      {goals.map((g) => {
        const saved = goalSaved(state, g.id);
        const pct = g.target > 0 ? Math.min(100, Math.round((saved / g.target) * 100)) : 0;
        const done = g.target > 0 && saved >= g.target;
        return (
          <View key={g.id} style={{ marginTop: space.xxxl }}>
            <SectionLabel
              end={
                <Text style={{ color: c.muted, fontSize: type.tiny }}>
                  {done ? 'اكتمل' : g.target ? `${pct}%` : ''}
                </Text>
              }
            >
              {g.name}
            </SectionLabel>
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                <Text style={{ color: c.ink, fontSize: 26, fontWeight: '700', writingDirection: 'ltr' }}>
                  {fmt(saved)}
                </Text>
                <Text style={{ color: c.muted, fontSize: type.tiny, fontWeight: '600' }}>
                  {curSym(state.settings.currency)}
                </Text>
              </View>
              <Text style={{ color: c.muted, fontSize: type.tiny, marginTop: space.sm }}>
                {g.target ? `من ${fmt(g.target)} ${curSym(state.settings.currency)}` : 'من غير مبلغ محدد'}
              </Text>
              {g.target ? <Meter pct={pct} color={cat('c-tahweesh')} /> : null}
              <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.xl }}>
                <View style={{ flex: 1 }}>
                  <Button title="زوّد فيه" variant="primary" small block onPress={() => onDeposit(g.id)} />
                </View>
                <View style={{ flex: 1 }}>
                  <Button title="تعديل" small block onPress={() => onEdit(g.id)} />
                </View>
              </View>
            </Card>
          </View>
        );
      })}

      <Button title="هدف جديد" block onPress={onAdd} style={{ marginTop: space.xxxl }} />
    </ScrollView>
  );
}
