import React from 'react';
import {
  ActivityIndicator, Pressable, StyleSheet, Switch as RNSwitch, Text, TextInput, View,
} from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from './theme';

/* ============================================================================
   مكوّنات الواجهة الأساسية. كلها بتقرا الألوان والمسافات من الثيم،
   فمفيش ألوان مكتوبة بالنص جوه الشاشات.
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

export function Card({
  children, plain, style,
}: { children: React.ReactNode; plain?: boolean; style?: StyleProp<ViewStyle> }) {
  const { c, space, radius } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: c.surface,
          borderColor: c.line,
          borderWidth: 1,
          borderRadius: radius.lg,
          paddingHorizontal: plain ? space.xl : space.xl,
          paddingVertical: plain ? space.sm : space.xl,
        },
        style,
      ]}
    >
      {children}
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
    variant === 'primary' ? c.accent : variant === 'quiet' ? c.line : variant === 'danger' ? c.danger : c.line2;
  const fg = variant === 'primary' ? c.onAccent : variant === 'danger' ? c.danger : c.ink2;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        {
          minHeight: small ? 42 : 48,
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
          transform: [{ scale: pressed ? 0.985 : 1 }],
          alignSelf: block ? 'stretch' : 'flex-start',
        },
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
        borderWidth: 1,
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
          minHeight: big ? 60 : 50,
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

export function Meter({ pct, over, thin }: { pct: number; over?: boolean; thin?: boolean }) {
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
          width: `${Math.max(0, Math.min(100, pct))}%`,
          height: '100%',
          borderRadius: radius.pill,
          backgroundColor: over ? c.danger : c.accent,
        }}
      />
    </View>
  );
}

export function ListRow({
  title, subtitle, amount, amountType, onPress, right,
}: {
  title: string;
  subtitle?: string;
  amount?: string;
  amountType?: 'in' | 'out';
  onPress?: () => void;
  right?: React.ReactNode;
}) {
  const { c, space, type } = useTheme();
  const content = (
    <>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ color: c.ink, fontSize: type.bodySm, fontWeight: '600' }}>
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} style={{ color: c.muted, fontSize: type.tiny, marginTop: 1 }}>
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
    minHeight: 60,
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
  const { c, space, type, radius } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: space.huge, paddingHorizontal: space.xl }}>
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: radius.pill,
          backgroundColor: c.surface2,
          borderWidth: 1,
          borderColor: c.line,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: space.xl,
        }}
      >
        <Ionicons name={icon} size={28} color={c.ink2} />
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
