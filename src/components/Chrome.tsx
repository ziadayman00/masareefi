import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { LiquidGlass } from '../glass/LiquidGlass';
import { haptic } from '../haptics';
import { monthLabel, shiftMonth } from '../domain/format';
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
  { id: 'tx', label: 'العمليات', icon: 'list-outline' },
  { id: 'budget', label: 'الميزانية', icon: 'stats-chart-outline' },
  { id: 'goals', label: 'التحويش', icon: 'disc-outline' },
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
    { id: 'tx', label: 'العمليات', icon: 'list-outline', on: 'list' },
    { id: 'budget', label: 'الميزانية', icon: 'bar-chart-outline', on: 'bar-chart' },
    { id: 'goals', label: 'التحويش', icon: 'disc-outline', on: 'disc' },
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
        backgroundColor: 'transparent',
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


/**
 * اختيار الشهر: الطاب بدل ما يودّيك شهر ورا من غير رجعة.
 * القائمة من 12 شهر ورا لحد شهر قدام، والحالي متعلّم.
 */
export function MonthPicker({
  visible, period, onClose, onSelect,
}: { visible: boolean; period: string; onClose: () => void; onSelect: (p: string) => void }) {
  const { c, dark } = useTheme();
  const insets = useSafeAreaInsets();
  const months = React.useMemo(() => {
    const out: string[] = [shiftMonth(period, 1)];
    for (let i = 0; i <= 12; i++) out.push(shiftMonth(period, -i));
    return out;
  }, [period]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable
        onPress={onClose}
        accessibilityLabel="إغلاق اختيار الشهر"
        style={{ flex: 1, backgroundColor: c.scrim, justifyContent: 'center', paddingHorizontal: 34 }}
      >
        <Pressable
          onPress={() => undefined}
          style={{
            borderRadius: 26, overflow: 'hidden',
            backgroundColor: dark ? '#1F2823' : '#FFFFFF',
            /* في الغامق الحافة لوحدها مش كفاية: السطح نفسه يبقى أعلى بفرق واضح */
            borderWidth: dark ? 1 : 0, borderColor: 'rgba(255,255,255,0.10)',
            shadowColor: '#000000', shadowOpacity: dark ? 0.65 : 0.16,
            shadowRadius: 34, shadowOffset: { width: 0, height: 16 }, elevation: 14,
            paddingTop: 14, paddingBottom: 14,
            marginTop: insets.top ? 0 : 0,
          }}
        >
          <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
            {months.map((m) => {
              const active = m === period;
              return (
                <Pressable
                  key={m}
                  onPress={() => {
                    haptic.select();
                    onSelect(m);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={({ pressed }) => ({
                    paddingVertical: 13, paddingHorizontal: 22,
                    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                    opacity: pressed ? 0.6 : 1,
                  })}
                >
                  <Text
                    style={{
                      color: active ? c.ink : c.ink2,
                      fontSize: 15.5,
                      fontWeight: active ? '800' : '500',
                    }}
                  >
                    {monthLabel(m)}
                  </Text>
                  {active ? <Ionicons name="checkmark" size={17} color={c.ink} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function MonthBar({
  label, sub, onPrev, onNext, title, period, onSelect,
}: {
  label: string; sub?: string; onPrev: () => void; onNext: () => void; title?: string;
  period?: string; onSelect?: (p: string) => void;
}) {
  const { c, dark } = useTheme();
  const [picking, setPicking] = React.useState(false);
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 6 }}>
        <Pressable
          onPress={() => {
            haptic.tick();
            if (period && onSelect) setPicking(true);
            else onPrev();
          }}
          accessibilityLabel="اختار الشهر"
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
      {period && onSelect ? (
        <MonthPicker
          visible={picking}
          period={period}
          onClose={() => setPicking(false)}
          onSelect={(p) => {
            setPicking(false);
            onSelect(p);
          }}
        />
      ) : null}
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
