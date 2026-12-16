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
  { id: 'goals', label: 'التحويش', icon: 'ellipse-outline' },
];

/**
 * الشريط السفلي: زجاج عايم فوق الورقة، أربع تابات والمايك في النص.
 * الزجاج هنا مسموح لأنه تحكم — الكروت فضلت سطح صلب.
 */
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
        onPress={() => {
          if (!on) haptic.select();
          onChange(t.id);
        }}
        accessibilityRole="tab"
        accessibilityState={{ selected: on }}
        style={{ flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 3 }}
      >
        <Ionicons name={t.icon} size={21} color={on ? c.accent : c.muted} />
        <Text style={{ color: on ? c.accent : c.muted, fontSize: 11, fontWeight: on ? '700' : '600' }}>
          {t.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={{ paddingHorizontal: 14, paddingBottom: insets.bottom + 8, paddingTop: 6, backgroundColor: c.page }}>
      <LiquidGlass corner={radius.xl} intensity={34}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.xs }}>
          {tabButton(TAB_LABELS[0])}
          {tabButton(TAB_LABELS[1])}
          {showMic ? (
            <Pressable
              onPress={() => {
                haptic.mic();
                onMic();
              }}
              accessibilityRole="button"
              accessibilityLabel="سجّل بالصوت"
              style={({ pressed }) => ({
                width: 56,
                height: 56,
                borderRadius: radius.pill,
                marginHorizontal: space.xs,
                transform: [{ scale: pressed ? 0.93 : 1 }],
                shadowColor: '#0E232A',
                shadowOpacity: 0.35,
                shadowRadius: 10,
                shadowOffset: { width: 0, height: 5 },
                elevation: 6,
              })}
            >
              <LinearGradient
                colors={micActive ? [c.accentInk, c.heroBottom] : [c.heroTop, c.heroBottom]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ flex: 1, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' }}
              >
                <LinearGradient
                  pointerEvents="none"
                  colors={['rgba(255,255,255,0.4)', 'rgba(255,255,255,0)']}
                  style={{ position: 'absolute', top: 0, left: 8, right: 8, height: 1 }}
                />
                <Ionicons name="mic-outline" size={24} color={c.heroInk} />
              </LinearGradient>
            </Pressable>
          ) : (
            <View style={{ width: 56 + space.xs * 2 }} />
          )}
          {tabButton(TAB_LABELS[2])}
          {tabButton(TAB_LABELS[3])}
        </View>
      </LiquidGlass>
    </View>
  );
}

/** تنقّل الشهر: سهمين واسم الشهر وتحتهم المدى */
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
