import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { LiquidGlass } from '../glass/LiquidGlass';
import { haptic } from '../haptics';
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
        paddingBottom: space.md,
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
  { id: 'goals', label: 'التحويش', icon: 'wallet-outline' },
];

/**
 * الشريط السفلي: زجاج عايم فوق الورقة، أربع تابات والمايك في النص.
 * الزجاج هنا مسموح لأنه تحكم — الكروت فضلت سطح صلب.
 */
export function TabBar({
  tab, onChange,
}: {
  tab: TabId | 'settings';
  onChange: (t: TabId) => void;
  onMic?: () => void;
  showMic?: boolean;
  micActive?: boolean;
}) {
  /* التصميم المعتمد: شريط مسطّح، 4 أيقونات بس، النشط مليان، والخامل 34% */
  const { c, dark } = useTheme();
  const items: {
    id: TabId;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    on: keyof typeof Ionicons.glyphMap;
  }[] = [
    { id: 'home', label: 'الشهر', icon: 'home-outline', on: 'home' },
    { id: 'tx', label: 'العمليات', icon: 'swap-horizontal-outline', on: 'swap-horizontal' },
    { id: 'budget', label: 'الميزانية', icon: 'bar-chart-outline', on: 'bar-chart' },
    { id: 'goals', label: 'التحويش', icon: 'wallet-outline', on: 'wallet' },
  ];
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
        paddingTop: 12,
        paddingBottom: 8,
        borderTopWidth: 1,
        borderTopColor: dark ? 'rgba(255,255,255,0.10)' : 'rgba(11,13,12,0.08)',
        backgroundColor: dark ? 'rgba(10,14,12,0.92)' : 'rgba(241,242,239,0.94)',
      }}
    >
      {items.map((it) => {
        const active = tab === it.id;
        return (
          <Pressable
            key={it.id}
            onPress={() => {
              haptic.select();
              onChange(it.id);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={it.label}
            style={{ flex: 1, alignItems: 'center', justifyContent: 'center', height: 50, gap: 4 }}
          >
            <Ionicons
              name={active ? it.on : it.icon}
              size={22}
              color={active ? c.ink : c.muted}
              style={{ opacity: active ? 1 : 0.34 }}
            />
            <Text
              style={{
                fontSize: 10.5,
                fontWeight: active ? '700' : '600',
                color: active ? c.ink : c.muted,
                opacity: active ? 1 : 0.5,
              }}
            >
              {it.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function MonthBar({
  label, sub, onPrev, onNext, title,
}: { label: string; sub?: string; onPrev: () => void; onNext: () => void; title?: string }) {
  const { c, dark } = useTheme();
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 6 }}>
        <Pressable
          onPress={() => {
            haptic.tick();
            onPrev();
          }}
          onLongPress={onNext}
          accessibilityLabel="الشهر السابق"
          style={({ pressed }) => ({
            flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 14,
            borderRadius: 999,
            backgroundColor: dark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.72)',
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Ionicons name="chevron-down" size={15} color={c.ink2} />
          <Text style={{ color: c.ink, fontSize: 14.5, fontWeight: '700' }}>{label}</Text>
        </Pressable>
        <View style={{ marginStart: 'auto' }}>
          <View
            style={{
              width: 40, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center',
              backgroundColor: dark ? 'rgba(255,255,255,0.08)' : '#FFFFFF',
            }}
          >
            <Text style={{ color: c.ink, fontSize: 16, fontWeight: '700' }}>ز</Text>
          </View>
        </View>
      </View>
      {title ? (
        <Text style={{ color: c.ink, fontSize: 34, fontWeight: '800', marginTop: 24 }}>{title}</Text>
      ) : null}
      {sub ? <Text style={{ color: c.muted, fontSize: 13, marginTop: 4 }}>{sub}</Text> : null}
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
