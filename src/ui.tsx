import React from 'react';
import {
  ActivityIndicator, Pressable, StyleSheet, Switch as RNSwitch, Text, TextInput, View,
} from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from './theme';

/* ============================================================================
   مكوّنات الواجهة. كل لون ومسافة من الثيم، ومفيش لون مكتوب في شاشة.
   الكارت بقى تلات طبقات: ظل ملوّن، سطح، ولمعة حرف علوي.
   ========================================================================== */

export function Screen({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c, space } = useTheme();
  return (
    <View style={[{ flex: 1, backgroundColor: c.page, paddingHorizontal: space.xl }, style]}>
      {children}
    </View>
  );
}

export function SectionLabel({ children, end }: { children: React.ReactNode; end?: React.ReactNode }) {
  const { c, space, type } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm, marginBottom: space.md }}>
      <Text style={{ color: c.muted, fontSize: type.tiny, fontWeight: '600' }}>{children}</Text>
      {end ? <View style={{ marginStart: 'auto' }}>{end}</View> : null}
    </View>
  );
}

/** كارت: ظل + سطح + لمعة على الحرف العلوي */
export function Card({
  children, plain, style, padded = true,
}: {
  children: React.ReactNode;
  plain?: boolean;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}) {
  const { c, space, radius, shadow } = useTheme();
  return (
    <View style={[shadow, { borderRadius: radius.lg, backgroundColor: c.surface }, style]}>
      <View
        style={{
          backgroundColor: c.surface,
          borderColor: c.line,
          borderWidth: StyleSheet.hairlineWidth,
          borderRadius: radius.lg,
          overflow: 'hidden',
          paddingHorizontal: plain ? space.lg : space.xl,
          paddingVertical: plain ? space.sm : padded ? space.xl : 0,
        }}
      >
        <LinearGradient
          pointerEvents="none"
          colors={[c.highlight, 'rgba(255,255,255,0)']}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1 }}
        />
        {children}
      </View>
    </View>
  );
}

/** كارت الشهر: السطح الوحيد الملوّن في الشاشة */
export function HeroCard({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c, space, radius, shadow } = useTheme();
  return (
    <View style={[shadow, { borderRadius: radius.xl, backgroundColor: c.heroBottom, shadowOpacity: 0.3, shadowColor: '#04241C' }, style]}>
      <LinearGradient
        colors={[c.heroTop, c.heroBottom]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: radius.xl, padding: space.xl, overflow: 'hidden' }}
      >
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0.34)', 'rgba(255,255,255,0)']}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1 }}
        />
        <View
          pointerEvents="none"
          style={{
            position: 'absolute', right: -46, top: -70, width: 190, height: 190, borderRadius: 999,
            backgroundColor: 'rgba(255,255,255,0.06)',
          }}
        />
        {children}
      </LinearGradient>
    </View>
  );
}

type ButtonVariant = 'primary' | 'default' | 'quiet' | 'danger';

export function Button({
  title, onPress, variant = 'default', icon, disabled, small, block, loading, style,
}: {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  small?: boolean;
  block?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { c, space, radius, type } = useTheme();
  const bg = variant === 'primary' ? c.accent : variant === 'quiet' ? 'transparent' : c.surface;
  const border =
    variant === 'primary' ? c.accent : variant === 'quiet' ? c.line2 : variant === 'danger' ? c.danger : c.line2;
  const fg = variant === 'primary' ? c.onAccent : variant === 'danger' ? c.danger : c.ink2;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        {
          minHeight: small ? 42 : 50,
          paddingHorizontal: small ? space.lg : space.xl,
          borderRadius: small ? radius.sm : radius.md,
          borderWidth: 1,
          borderColor: border,
          backgroundColor: bg,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: space.sm,
          opacity: disabled ? 0.45 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
          alignSelf: block ? 'stretch' : 'flex-start',
        },
        variant === 'default' ? { shadowColor: '#1B3A5C', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 1 } : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
          <Text style={{ color: fg, fontSize: small ? 14 : type.bodySm, fontWeight: '600' }}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

/** شيبس التصنيف: مربع أيقونة بلون البند */
export function CatChip({
  categoryId, icon, size = 38,
}: { categoryId: string; icon: keyof typeof Ionicons.glyphMap; size?: number }) {
  const { cat, catSoft, radius } = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.md - 2,
        backgroundColor: catSoft(categoryId),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={icon} size={Math.round(size * 0.48)} color={cat(categoryId)} />
    </View>
  );
}

/** النقطة الصغيرة جنب العملية */
export function CatDot({ categoryId, size = 8 }: { categoryId: string; size?: number }) {
  const { cat } = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: 999, backgroundColor: cat(categoryId) }} />
  );
}

export function Chip({
  label, active, onPress,
}: { label: string; active?: boolean; onPress: () => void }) {
  const { c, radius, space, type } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={({ pressed }) => ({
        minHeight: 42,
        paddingHorizontal: space.lg,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: active ? c.ink : c.line2,
        backgroundColor: active ? c.ink : c.surface,
        justifyContent: 'center',
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <Text style={{ color: active ? c.surface : c.ink2, fontSize: type.small, fontWeight: active ? '700' : '500' }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options, value, onChange,
}: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const { c, radius, space, type } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        padding: space.xs,
        gap: space.xs,
        backgroundColor: c.surface2,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: c.line,
        borderRadius: radius.md,
      }}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={{
              flex: 1,
              minHeight: 42,
              borderRadius: radius.sm,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? c.surface : 'transparent',
            }}
          >
            <Text style={{ color: on ? c.ink : c.ink2, fontSize: type.small, fontWeight: '600' }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({
  label, children, hint, error,
}: { label?: string; children: React.ReactNode; hint?: string; error?: string }) {
  const { c, space, type } = useTheme();
  return (
    <View style={{ marginBottom: space.lg }}>
      {label ? (
        <Text style={{ color: c.ink2, fontSize: type.small, fontWeight: '600', marginBottom: space.sm }}>
          {label}
        </Text>
      ) : null}
      {children}
      {error ? <Text style={{ color: c.danger, fontSize: type.tiny, marginTop: space.xs }}>{error}</Text> : null}
      {hint ? <Text style={{ color: c.muted, fontSize: type.tiny, marginTop: space.sm }}>{hint}</Text> : null}
    </View>
  );
}

export function Input(props: React.ComponentProps<typeof TextInput> & { big?: boolean }) {
  const { c, radius, space, type } = useTheme();
  const { big, style, ...rest } = props;
  return (
    <TextInput
      placeholderTextColor={c.muted}
      {...rest}
      style={[
        {
          minHeight: big ? 62 : 50,
          borderWidth: 1,
          borderColor: c.line2,
          borderRadius: radius.md,
          backgroundColor: c.surface,
          color: c.ink,
          paddingHorizontal: space.lg,
          fontSize: big ? 28 : type.body,
          fontWeight: big ? '700' : '400',
          textAlign: big ? 'center' : 'right',
          writingDirection: 'rtl',
        } as TextStyle,
        style,
      ]}
    />
  );
}

/** شريط القياس. لو ادّيت color بيستخدم لون التصنيف، ولو عدّى بيبقى أحمر. */
export function Meter({
  pct, over, thin, color,
}: { pct: number; over?: boolean; thin?: boolean; color?: string }) {
  const { c, radius } = useTheme();
  return (
    <View
      style={{
        height: thin ? 6 : 8,
        borderRadius: radius.pill,
        backgroundColor: c.line,
        overflow: 'hidden',
        marginTop: 12,
      }}
    >
      <View
        style={{
          width: `${Math.max(2, Math.min(100, pct))}%`,
          height: '100%',
          borderRadius: radius.pill,
          backgroundColor: over ? c.danger : color ?? c.accent,
        }}
      />
    </View>
  );
}

export function ListRow({
  title, subtitle, amount, amountType, onPress, right, categoryId, icon,
}: {
  title: string;
  subtitle?: string;
  amount?: string;
  amountType?: 'in' | 'out';
  onPress?: () => void;
  right?: React.ReactNode;
  /** لو موجودة بترسم شيبس أيقونة ونقطة بلون التصنيف */
  categoryId?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const { c, space, type } = useTheme();
  const content = (
    <>
      {categoryId ? <CatChip categoryId={categoryId} icon={icon ?? 'pricetag-outline'} /> : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {categoryId ? <CatDot categoryId={categoryId} size={7} /> : null}
          <Text numberOfLines={1} style={{ color: c.ink, fontSize: type.bodySm, fontWeight: '600' }}>
            {title}
          </Text>
        </View>
        {subtitle ? (
          <Text numberOfLines={1} style={{ color: c.muted, fontSize: type.tiny, marginTop: 2 }}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {amount ? (
        <Text
          style={{
            color: amountType === 'in' ? c.accent : c.ink,
            fontSize: type.bodySm,
            fontWeight: '700',
            writingDirection: 'ltr',
          }}
        >
          {amount}
        </Text>
      ) : null}
      {right}
    </>
  );

  const base: ViewStyle = {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.line,
  };

  if (!onPress) {
    return <View style={[base, { borderTopWidth: 0 }]}>{content}</View>;
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [base, { opacity: pressed ? 0.7 : 1 }]}
    >
      {content}
    </Pressable>
  );
}

export function Banner({
  children, tone = 'danger',
}: { children: React.ReactNode; tone?: 'danger' | 'info' }) {
  const { c, radius, space, type } = useTheme();
  return (
    <View
      style={{
        backgroundColor: tone === 'danger' ? c.dangerSoft : c.accentSoft,
        borderColor: tone === 'danger' ? c.danger : c.accent,
        borderWidth: StyleSheet.hairlineWidth,
        borderRadius: radius.md,
        paddingHorizontal: space.lg,
        paddingVertical: space.md,
        marginBottom: space.md,
      }}
    >
      <Text style={{ color: c.ink, fontSize: type.tiny, lineHeight: 20 }}>{children}</Text>
    </View>
  );
}

export function EmptyState({
  icon, title, body, action, secondary,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
  action?: { label: string; onPress: () => void };
  secondary?: { label: string; onPress: () => void };
}) {
  const { c, space, type, radius, shadow } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: space.huge, paddingHorizontal: space.xl }}>
      <View
        style={[
          shadow,
          {
            width: 68,
            height: 68,
            borderRadius: radius.pill,
            backgroundColor: c.surface,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: c.line,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: space.xl,
          },
        ]}
      >
        <Ionicons name={icon} size={28} color={c.accent} />
      </View>
      <Text style={{ color: c.ink, fontSize: type.h2, fontWeight: '700', marginBottom: space.sm, textAlign: 'center' }}>
        {title}
      </Text>
      <Text style={{ color: c.muted, fontSize: type.small, lineHeight: 24, textAlign: 'center', marginBottom: space.xl }}>
        {body}
      </Text>
      {action ? (
        <Button title={action.label} variant="primary" block onPress={action.onPress} />
      ) : null}
      {secondary ? (
        <Button title={secondary.label} variant="quiet" block onPress={secondary.onPress} style={{ marginTop: space.sm }} />
      ) : null}
    </View>
  );
}

export function Toggle({
  value, onChange, label,
}: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const { c } = useTheme();
  return (
    <RNSwitch
      accessibilityLabel={label}
      value={value}
      onValueChange={onChange}
      trackColor={{ false: c.line2, true: c.accent }}
      thumbColor={c.surface}
    />
  );
}
