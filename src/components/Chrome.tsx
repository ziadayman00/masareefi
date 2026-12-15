import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import type { TabId } from '../domain/types';

/** الهيدر: عنوان، سطر تحته (أو رسالة حالة مكانه)، وزرار واحد على الشمال. */
export function Header({
  title, subtitle, actionIcon, onAction, actionLabel, status,
}: {
  title: string;
  subtitle: string;
  actionIcon: keyof typeof Ionicons.glyphMap;
  onAction: () => void;
  actionLabel: string;
  /** لو موجودة بتحل مكان السطر، فمفيش أي حاجة بتترسم فوق المحتوى */
  status?: string | null;
}) {
  const { c, space, type } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        paddingHorizontal: space.xl,
        paddingTop: space.sm,
        paddingBottom: space.sm,
        backgroundColor: c.page,
      }}
    >
      <Pressable
        onPress={onAction}
        accessibilityRole="button"
        accessibilityLabel={actionLabel}
        hitSlop={8}
        style={({ pressed }) => ({
          width: 44,
          height: 44,
          borderRadius: 999,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: pressed ? c.surface : 'transparent',
        })}
      >
        <Ionicons name={actionIcon} size={21} color={c.ink2} />
      </Pressable>

      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: c.ink, fontSize: type.h1, fontWeight: '700', textAlign: 'right' }}>
          {title}
        </Text>
        <Text
          numberOfLines={1}
          style={{
            color: status ? c.accent : c.muted,
            fontSize: type.tiny,
            fontWeight: status ? '700' : '400',
            marginTop: 1,
            textAlign: 'right',
          }}
        >
          {status ?? subtitle}
        </Text>
      </View>
    </View>
  );
}

const TAB_LABELS: { id: TabId; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'home', label: 'الشهر', icon: 'home-outline' },
  { id: 'tx', label: 'العمليات', icon: 'swap-horizontal-outline' },
  { id: 'budget', label: 'الميزانية', icon: 'stats-chart-outline' },
  { id: 'goals', label: 'التحويش', icon: 'ellipse-outline' },
];

/** الشريط السفلي: أربع تابات والمايك في النص. الشريط هو اللي بيحجز مساحته. */
export function TabBar({
  tab, onChange, onMic, showMic, micActive,
}: {
  tab: TabId | 'settings';
  onChange: (t: TabId) => void;
  onMic: () => void;
  showMic: boolean;
  micActive?: boolean;
}) {
  const { c, space, type, radius } = useTheme();
  const insets = useSafeAreaInsets();

  const tabButton = (t: (typeof TAB_LABELS)[number]) => {
    const on = tab === t.id;
    return (
      <Pressable
        key={t.id}
        onPress={() => onChange(t.id)}
        accessibilityRole="tab"
        accessibilityState={{ selected: on }}
        style={{ flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 2 }}
      >
        <Ionicons name={t.icon} size={22} color={on ? c.accent : c.muted} />
        <Text style={{ color: on ? c.accent : c.muted, fontSize: 11, fontWeight: '600' }}>{t.label}</Text>
      </Pressable>
    );
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: c.surface,
        borderTopWidth: 1,
        borderTopColor: c.line,
        paddingBottom: insets.bottom,
        paddingHorizontal: space.sm,
      }}
    >
      {tabButton(TAB_LABELS[0])}
      {tabButton(TAB_LABELS[1])}
      {showMic ? (
        <Pressable
          onPress={onMic}
          accessibilityRole="button"
          accessibilityLabel="سجّل بالصوت"
          style={({ pressed }) => ({
            width: 52,
            height: 52,
            borderRadius: radius.pill,
            backgroundColor: micActive ? c.accentInk : c.accent,
            alignItems: 'center',
            justifyContent: 'center',
            marginHorizontal: space.sm,
            transform: [{ scale: pressed ? 0.94 : 1 }],
          })}
        >
          <Ionicons name="mic-outline" size={24} color={c.onAccent} />
        </Pressable>
      ) : (
        <View style={{ width: 52 + space.sm * 2 }} />
      )}
      {tabButton(TAB_LABELS[2])}
      {tabButton(TAB_LABELS[3])}
    </View>
  );
}

/** تنقّل الشهر: سهمين واسم الشهر وتحتهم المدى */
export function MonthBar({
  label, sub, onPrev, onNext,
}: { label: string; sub: string; onPrev: () => void; onNext: () => void }) {
  const { c, space, type } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: space.xs }}>
      <Pressable
        onPress={onPrev}
        accessibilityLabel="الشهر السابق"
        hitSlop={8}
        style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
      >
        <Ionicons name="chevron-forward" size={20} color={c.ink2} />
      </Pressable>
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Text style={{ color: c.ink, fontSize: type.body, fontWeight: '700' }}>{label}</Text>
        <Text style={{ color: c.muted, fontSize: type.tiny, marginTop: 1 }}>{sub}</Text>
      </View>
      <Pressable
        onPress={onNext}
        accessibilityLabel="الشهر الجاي"
        hitSlop={8}
        style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
      >
        <Ionicons name="chevron-back" size={20} color={c.ink2} />
      </Pressable>
    </View>
  );
}

/** تغيير التاريخ بيوم: بسيط ومضمون من غير أي مكتبة كالندر */
export function DateStepper({ label, onPrev, onNext }: { label: string; onPrev: () => void; onNext: () => void }) {
  const { c, space, type, radius } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: c.line2,
        borderRadius: radius.md,
        backgroundColor: c.surface,
        minHeight: 50,
        paddingHorizontal: space.sm,
      }}
    >
      <Pressable
        onPress={onPrev}
        accessibilityLabel="يوم قبل"
        hitSlop={6}
        style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
      >
        <Ionicons name="remove" size={20} color={c.ink2} />
      </Pressable>
      <Text style={{ flex: 1, textAlign: 'center', color: c.ink, fontSize: type.bodySm, fontWeight: '600' }}>
        {label}
      </Text>
      <Pressable
        onPress={onNext}
        accessibilityLabel="يوم بعد"
        hitSlop={6}
        style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
      >
        <Ionicons name="add" size={20} color={c.ink2} />
      </Pressable>
    </View>
  );
}
