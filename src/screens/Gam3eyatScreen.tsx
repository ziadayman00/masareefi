import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { useStore } from '../store';
import { fmt, curSym, monthLabel } from '../domain/format';
import { thisPeriod } from '../domain/period';
import { money, status, turnMonth } from '../lib/jameya';
import { haptic } from '../haptics';

/**
 * الجمعيات — التصميم المعتمد: عنوان كبير، هيرو في النص، دواير الأعضاء،
 * شرطات التقدم، وتلات أرقام. مفيش كروت.
 */

export function Gam3eyatScreen({ onAdd }: { onAdd: () => void }) {
  const { c, dark } = useTheme();
  const { state } = useStore();
  const period = thisPeriod(state.settings.monthStart);
  const sym = curSym(state.settings.currency);
  const list = state.jameyas ?? [];
  const mine = list[0];
  const st = mine
    ? status(
        {
          id: mine.id,
          name: mine.name,
          members: mine.members,
          installment: mine.installment,
          startMonth: mine.startMonth,
          myIndex: mine.myIndex,
        },
        period,
      )
    : null;

  const glass = {
    backgroundColor: dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.85)',
    borderWidth: 1,
    borderColor: dark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.9)',
  } as const;

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120, paddingHorizontal: 22 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6 }}>
        <View
          style={{
            width: 40, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center',
            backgroundColor: dark ? 'rgba(255,255,255,0.08)' : '#FFFFFF',
          }}
        >
          <Text style={{ color: c.ink, fontSize: 16, fontWeight: '700' }}>ز</Text>
        </View>
        <Pressable
          onPress={() => {
            haptic.select();
            onAdd();
          }}
          accessibilityRole="button"
          accessibilityLabel="جمعية جديدة"
          hitSlop={12}
          style={({ pressed }) => ({
            width: 40, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center',
            opacity: pressed ? 0.7 : 1, ...glass,
          })}
        >
          <Ionicons name="ellipsis-horizontal" size={18} color={c.ink2} />
        </Pressable>
      </View>

      <Text style={{ color: c.ink, fontSize: 34, fontWeight: '800', marginTop: 16 }}>الجمعيات</Text>
      <Text style={{ color: c.muted, fontSize: 13, marginTop: 4 }}>
        {list.length === 0 ? 'مفيش جمعيات لسه' : `${list.length} جمعية شغالة`}
      </Text>

      {!mine || !st ? (
        <View style={{ alignItems: 'center', paddingVertical: 70 }}>
          <Text style={{ color: c.muted, fontSize: 14, textAlign: 'center', lineHeight: 22 }}>
            {'اعمل جمعية، حدّد القسط وعدد الأفراد،\nوالتطبيق يحسب دورك والشهر الجاي.'}
          </Text>
        </View>
      ) : (
        <>
          <View style={{ alignItems: 'center', marginTop: 24 }}>
            <Text style={{ color: c.muted, fontSize: 12.5 }}>
              {st.myTurnNow ? 'الدور عليك الشهر ده' : `دورك في ${monthLabel(st.myTurnMonth)}`}
            </Text>
            <Text style={{ color: c.ink, fontSize: 22, fontWeight: '700', marginTop: 8 }}>{mine.name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 2 }}>
              <Text
                style={{
                  color: c.ink, fontSize: 62, fontWeight: '800', letterSpacing: -1.5,
                  writingDirection: 'ltr', lineHeight: 70,
                }}
              >
                {fmt(st.pot)}
              </Text>
              <Text style={{ color: c.muted, fontSize: 15, fontWeight: '600' }}>{sym}</Text>
            </View>
          </View>

          <View
            style={{
              alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14,
            }}
          >
            <Text style={{ color: c.ink, fontSize: 13, fontWeight: '600' }}>
              {`القسط ${fmt(mine.installment)} ${sym}`}
            </Text>
            <Text style={{ color: c.muted, fontSize: 13 }}>·</Text>
            <Text style={{ color: c.ink, fontSize: 13, fontWeight: '600' }}>{`${mine.members.length} أفراد`}</Text>
            <Text style={{ color: c.muted, fontSize: 13 }}>·</Text>
            <Text style={{ color: c.muted, fontSize: 13 }}>
              {`الشهر ${Math.min(mine.members.length, st.paidCount || 1)} من ${mine.members.length}`}
            </Text>
          </View>

          {/* دواير الأعضاء */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 }}>
            {mine.members.map((m, i) => ({ m, i })).reverse().map(({ m, i }) => (
              <View key={`${m}-${i}`} style={{ alignItems: 'center', width: 56 }}>
                <View
                  style={{
                    width: 56, height: 56, borderRadius: 999, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: dark ? 'rgba(255,255,255,0.08)' : '#FFFFFF',
                    borderWidth: i === mine.myIndex ? 1.5 : 0,
                    borderColor: c.ink,
                  }}
                >
                  <Text style={{ color: c.ink, fontSize: 16, fontWeight: '700' }}>{m.slice(0, 1)}</Text>
                </View>
                <Text numberOfLines={1} style={{ color: i === mine.myIndex ? c.ink : c.muted, fontSize: 11, marginTop: 7 }}>
                  {i === mine.myIndex ? 'أنا' : m}
                </Text>
              </View>
            ))}
          </View>

          {/* شرطات التقدم — بنفس ترتيب الدواير، أول عضو على الشمال */}
          <View style={{ flexDirection: 'row', gap: 4, marginTop: 18, direction: 'rtl' }}>
            {mine.members.map((_, i) => (
              <View
                key={i}
                style={{
                  flex: 1, height: 2, borderRadius: 99,
                  backgroundColor: mine.members.length - 1 - i < st.paidCount ? c.ink : c.track,
                }}
              />
            ))}
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 16 }}>
            <View style={{ flex: 1, paddingStart: 0 }}>
              <Text numberOfLines={1} style={{ color: c.ink, fontSize: 19, fontWeight: '800', writingDirection: 'ltr' }}>
                {fmt(st.paidCount * mine.installment)}
              </Text>
              <Text style={{ color: c.muted, fontSize: 12, marginTop: 3 }}>اتحوّش</Text>
            </View>
            <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: c.line }} />
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text numberOfLines={1} style={{ color: c.ink, fontSize: 19, fontWeight: '800', writingDirection: 'ltr' }}>
                {fmt(st.remainingForMe)}
              </Text>
              <Text style={{ color: c.muted, fontSize: 12, marginTop: 3 }}>الباقي عليك</Text>
            </View>
            <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: c.line }} />
            <View style={{ flex: 1, alignItems: 'flex-end' }}>
              <Text numberOfLines={1} style={{ color: c.ink, fontSize: 19, fontWeight: '800' }}>
                {st.nextDueMonth ? monthLabel(st.nextDueMonth) : 'خلصت'}
              </Text>
              <Text style={{ color: c.muted, fontSize: 12, marginTop: 3 }}>القسط الجاي</Text>
            </View>
          </View>

          {list.length > 1 ? (
            <View style={{ marginTop: 20 }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                <View style={{ flexShrink: 1 }}>
                  <Text numberOfLines={1} style={{ color: c.ink, fontSize: 15.5, fontWeight: '700' }}>
                    {list[1].name}
                  </Text>
                  <Text numberOfLines={1} style={{ color: c.muted, fontSize: 12.5, marginTop: 4 }}>
                    {`${list[1].members.length} أفراد · القسط ${fmt(list[1].installment)} ${sym}`}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-start' }}>
                  <Text style={{ color: c.muted, fontSize: 12 }}>عليك</Text>
                  <Text style={{ color: c.ink, fontSize: 15.5, fontWeight: '700', marginTop: 2, writingDirection: 'ltr' }}>
                    {fmt(list[1].installment)}
                  </Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 4, marginTop: 10, direction: 'rtl' }}>
                {list[1].members.map((_, i) => (
                  <View key={i} style={{ flex: 1, height: 2, borderRadius: 99, backgroundColor: c.track }} />
                ))}
              </View>
            </View>
          ) : null}

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 16 }}>
            <View style={{ width: 5, height: 5, borderRadius: 99, backgroundColor: c.ink, opacity: 0.55 }} />
            <Text style={{ color: c.muted, fontSize: 12.5 }}>هيوصلك تنبيه قبل القسط بـ3 أيام</Text>
          </View>
        </>
      )}

      <Pressable
        onPress={() => {
          haptic.select();
          onAdd();
        }}
        accessibilityRole="button"
        style={({ pressed }) => ({
          height: 56, borderRadius: 999, alignItems: 'center', justifyContent: 'center',
          backgroundColor: c.accent, marginTop: 20, marginBottom: 8, transform: [{ scale: pressed ? 0.98 : 1 }],
        })}
      >
        <Text style={{ color: c.onAccent, fontSize: 17, fontWeight: '700' }}>اعمل جمعية جديدة</Text>
      </Pressable>
    </ScrollView>
  );
}
