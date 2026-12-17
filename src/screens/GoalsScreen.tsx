import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { useStore } from '../store';
import { arCount, curSym, fmt } from '../domain/format';
import { goalSaved } from '../domain/selectors';
import { haptic } from '../haptics';
import { SettingsAvatar } from '../ui';

/**
 * الأهداف — نفس لغة الرئيسية: مفيش كروت ولا حدود.
 * رقم كبير فوق، وصفوف أهداف بشرطة رفيعة ونسبة.
 */
export function GoalsScreen({
  onAdd, onEdit, onDeposit,
}: {
  onAdd: () => void;
  onEdit: (id: string) => void;
  onDeposit: (id: string) => void;
}) {
  const { c, dark } = useTheme();
  const { state } = useStore();
  const sym = curSym(state.settings.currency);
  const goals = state.goals.filter((g) => !g.archived);
  const savedTotal = goals.reduce((s, g) => s + goalSaved(state, g.id), 0);
  const targetTotal = goals.reduce((s, g) => s + g.target, 0);
  const pctAll = targetTotal > 0 ? Math.min(100, Math.round((savedTotal / targetTotal) * 100)) : 0;

  if (goals.length === 0) {
    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120, paddingHorizontal: 22 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6 }}>
          <SettingsAvatar />
        </View>

        <View style={{ alignItems: 'center', paddingTop: 40 }}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 999,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: dark ? 'rgba(255,255,255,0.08)' : '#FFFFFF',
              shadowColor: '#0B1A14',
              shadowOpacity: dark ? 0 : 0.06,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 5 },
              elevation: dark ? 0 : 2,
            }}
          >
            <Ionicons name="wallet-outline" size={26} color={c.ink2} />
          </View>
          <Text style={{ color: c.ink, fontSize: 20, fontWeight: '800', marginTop: 18 }}>مفيش هدف لسه</Text>
          <Text
            style={{
              color: c.muted,
              fontSize: 13.5,
              textAlign: 'center',
              lineHeight: 22,
              marginTop: 8,
              paddingHorizontal: 12,
            }}
          >
            {'حط هدف (لابتوب، سفر، احتياطي) وزوّد فيه لما تقدر.\nكل مبلغ بيتسجل مصروف تحويش، فبيبان في حسابات الشهر.'}
          </Text>
        </View>
        <Pressable
          onPress={() => {
            haptic.select();
            onAdd();
          }}
          accessibilityRole="button"
          style={({ pressed }) => ({
            height: 56,
            borderRadius: 999,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: c.accent,
            marginTop: 34,
            transform: [{ scale: pressed ? 0.98 : 1 }],
          })}
        >
          <Text style={{ color: c.onAccent, fontSize: 17, fontWeight: '700' }}>اعمل هدف</Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 120, paddingHorizontal: 22 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6 }}>
        <SettingsAvatar />
      </View>

      <Text style={{ color: c.ink, fontSize: 34, fontWeight: '800', marginTop: 16 }}>الأهداف</Text>
      <Text style={{ color: c.muted, fontSize: 13, marginTop: 4 }}>
        {arCount(goals.length, 'هدف واحد شغال', 'هدفين شغالين', 'أهداف شغالة')}
      </Text>

      {/* الرقم الكبير: المحوّش في كل الأهداف */}
      <View style={{ alignItems: 'center', marginTop: 22 }}>
        <Text style={{ color: c.muted, fontSize: 13 }}>
          {`محوّش في ${arCount(goals.length, 'هدف واحد', 'هدفين', 'أهداف')}`}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 2 }}>
          <Text style={{ color: c.muted, fontSize: 15, fontWeight: '600' }}>{sym}</Text>
          <Text style={{ color: c.ink, fontSize: 58, fontWeight: '800', letterSpacing: -1.5, lineHeight: 66 }}>
            {fmt(savedTotal)}
          </Text>
        </View>
        {targetTotal > 0 ? (
          <>
            <View style={{ height: 2, alignSelf: 'stretch', backgroundColor: c.track, marginTop: 18, flexDirection: 'row', direction: 'rtl' }}>
              <View style={{ width: `${Math.max(2, pctAll)}%`, height: 2, backgroundColor: c.ink }} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch', marginTop: 8 }}>
              <Text style={{ color: c.muted, fontSize: 12.5, writingDirection: 'ltr' }}>
                {`${fmt(savedTotal)} / ${fmt(targetTotal)}`}
              </Text>
              <Text style={{ color: c.ink, fontSize: 12.5, fontWeight: '700' }}>{`%${pctAll}`}</Text>
            </View>
          </>
        ) : null}
      </View>

      {goals.map((g) => {
        const saved = goalSaved(state, g.id);
        const pct = g.target > 0 ? Math.min(100, Math.round((saved / g.target) * 100)) : 0;
        const done = g.target > 0 && saved >= g.target;
        return (
          <View key={g.id} style={{ paddingTop: 22 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
              <Text numberOfLines={1} style={{ flex: 1, color: c.ink, fontSize: 16, fontWeight: '700' }}>
                {g.name}
              </Text>
              <Text style={{ color: done ? c.ink : c.muted, fontSize: 12.5, fontWeight: done ? '700' : '400' }}>
                {done ? 'اكتمل' : g.target ? `%${pct}` : ''}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 6 }}>
              <Text style={{ color: c.ink, fontSize: 24, fontWeight: '800', writingDirection: 'ltr' }}>
                {fmt(saved)}
              </Text>
              <Text style={{ color: c.muted, fontSize: 12, fontWeight: '600', marginStart: 6 }}>{sym}</Text>
              <Text style={{ color: c.muted, fontSize: 12.5, marginStart: 'auto' }}>
                {g.target ? `من ${fmt(g.target)}` : 'من غير مبلغ محدد'}
              </Text>
            </View>

            {g.target ? (
              <View style={{ height: 2, backgroundColor: c.track, marginTop: 12, flexDirection: 'row', direction: 'rtl' }}>
                <View style={{ width: `${Math.max(2, pct)}%`, height: 2, backgroundColor: c.ink }} />
              </View>
            ) : null}

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 14 }}>
              <Pressable
                onPress={() => {
                  haptic.select();
                  onDeposit(g.id);
                }}
                accessibilityRole="button"
                accessibilityLabel={`زوّد في ${g.name}`}
                style={({ pressed }) => ({ opacity: pressed ? 0.55 : 1, flexDirection: 'row', alignItems: 'center', gap: 6 })}
              >
                <Ionicons name="add" size={16} color={c.ink} />
                <Text style={{ color: c.ink, fontSize: 14, fontWeight: '700' }}>زوّد فيه</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  haptic.tick();
                  onEdit(g.id);
                }}
                accessibilityRole="button"
                accessibilityLabel={`تعديل ${g.name}`}
                style={({ pressed }) => ({ opacity: pressed ? 0.55 : 1 })}
              >
                <Text style={{ color: c.muted, fontSize: 14, fontWeight: '600' }}>تعديل</Text>
              </Pressable>
            </View>
          </View>
        );
      })}

      <Pressable
        onPress={() => {
          haptic.select();
          onAdd();
        }}
        accessibilityRole="button"
        style={({ pressed }) => ({
          height: 56,
          borderRadius: 999,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: c.accent,
          marginTop: 34,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        })}
      >
        <Text style={{ color: c.onAccent, fontSize: 17, fontWeight: '700' }}>هدف جديد</Text>
      </Pressable>
    </ScrollView>
  );
}
