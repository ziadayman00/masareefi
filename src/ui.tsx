import React from 'react';
import {
  ActivityIndicator, Animated, Pressable, StyleSheet, Text, TextInput, View,
} from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from './theme';
import { LiquidGlass } from './glass/LiquidGlass';
import { useBackdrop } from './glass/backdrop';

/* ============================================================================
   مكوّنات الواجهة. كل لون ومسافة من الثيم، ومفيش لون مكتوب في شاشة.
   الكارت بقى تلات طبقات: ظل ملوّن، سطح، ولمعة حرف علوي.
   ========================================================================== */

/**
 * الخلفية: مجال دافي-بارد بيغطي الشاشة كلها.
 * مش زينة: الزجاج بياخد لونه وانكساره من اللي وراه، فلو الخلفية لون سادة
 * الزجاج بيبان لوح أبيض. توهج كريمي فوق يمين، منت فوق شمال، ولمحة منت تحت.
 * تدرّجات خطية متطابقة الأطراف، فمفيش حرف مقطوع في أي اتجاه.
 */
export function Backdrop() {
  const { c, dark } = useTheme();
  const mint = dark ? '#10302C' : '#CFDEDA';
  const warm = dark ? '#0B1512' : c.bgA;
  const under = dark ? '#051C18' : '#EAF2EF';
  const fade = (hex: string) => hex + '00';
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: c.bgC }]}>
      <LinearGradient
        pointerEvents="none"
        colors={[mint, fade(mint)]}
        locations={[0, 0.34]}
        start={{ x: 0.02, y: 0 }}
        end={{ x: 0.5, y: 0.42 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        pointerEvents="none"
        colors={[warm, fade(warm)]}
        locations={[0, 0.38]}
        start={{ x: 0.98, y: 0.01 }}
        end={{ x: 0.4, y: 0.34 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        pointerEvents="none"
        colors={[fade(under), under]}
        locations={[0.55, 1]}
        start={{ x: 0.5, y: 0.5 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {/* الطبقة الرابعة: غمقة باردة هادية في النص، عشان المجال ميبقاش مسطّح تحت الهيرو */}
      <LinearGradient
        pointerEvents="none"
        colors={[fade(dark ? '#0B1512' : '#E9EFEC'), dark ? '#0B1512' : '#E9EFEC', fade(dark ? '#0B1512' : '#E9EFEC')]}
        locations={[0.3, 0.74, 0.97]}
        start={{ x: 0.5, y: 0.15 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

/** خلفية الشاشة: نفس مجال الخلفية + الهوامش */
export function Screen({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flex: 1 }, style]}>
      <Backdrop />
      <View style={{ flex: 1, paddingHorizontal: 24 }}>{children}</View>
    </View>
  );
}

/** حبة الشهر: زجاج سايل حقيقي. الشيفرون على شمال الكلام زي الموك. */
export function MonthPill({ label, onPress }: { label: string; onPress: () => void }) {
  const { c, dark } = useTheme();
  const shot = useBackdrop();
  return (
    <LiquidGlass
      corner={19}
      intensity={26}
      onPress={onPress}
      accessibilityLabel="اختار الشهر"
      captureTarget={shot}
      captureKey={`pill:${label}`}
      tint={dark ? 'rgba(28,14,6,0.25)' : 'rgba(255,246,228,0.34)'}
      style={{
        height: 38,
        /* مفيش elevation على سطح شفاف: ظل أندرويد بيبان من جوه الزجاج وبيغسّله */
        shadowColor: '#0B1A14',
        shadowOpacity: dark ? 0 : 0.07,
        shadowRadius: 9,
        shadowOffset: { width: 0, height: 3 },
        elevation: 0,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 14 }}>
        <Text style={{ color: dark ? c.ink2 : '#5F6661', fontSize: 14.5, fontWeight: '600' }}>{label}</Text>
        <Ionicons name="chevron-down" size={15} color={c.ink2} />
      </View>
    </LiquidGlass>
  );
}

/**
 * مسار الإعدادات في الـ context، مش prop على كل شاشة.
 * أي شاشة بتحط SettingsAvatar بتاخد المسار مجانًا، ومستحيل تنساه.
 */
export const SettingsRoute = React.createContext<(() => void) | null>(null);

export function SettingsAvatar() {
  const open = React.useContext(SettingsRoute);
  return (
    <Pressable
      onPress={open ?? undefined}
      disabled={!open}
      accessibilityRole="button"
      accessibilityLabel="الإعدادات"
      hitSlop={12}
      style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
    >
      <AvatarBubble />
    </Pressable>
  );
}

/** الأفاتار: نفس الزجاج، فبياخد دفء الخلفية زي الموك بدل ما يكون أبيض سادة. */
export function AvatarBubble({ letter = 'ز' }: { letter?: string }) {
  const { c, dark } = useTheme();
  const shot = useBackdrop();
  return (
    <LiquidGlass
      corner={20}
      intensity={24}
      captureTarget={shot}
      captureKey="avatar"
      tint={dark ? 'rgba(255,255,255,0.06)' : 'rgba(255,246,228,0.72)'}
      style={{
        width: 40,
        height: 40,
        shadowColor: '#0B1A14',
        shadowOpacity: dark ? 0 : 0.07,
        shadowRadius: 9,
        shadowOffset: { width: 0, height: 3 },
        elevation: 0,
      }}
    >
      <View style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: c.ink, fontSize: 16, fontWeight: '700' }}>{letter}</Text>
      </View>
    </LiquidGlass>
  );
}

export function SectionLabel({
  children, end, top = 0,
}: { children: React.ReactNode; end?: React.ReactNode; top?: number }) {
  const { c, space, type } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm, marginBottom: space.md, marginTop: top }}>
      <Text style={{ color: c.muted, fontSize: type.tiny, fontWeight: '600' }}>{children}</Text>
      {end ? <View style={{ marginStart: 'auto' }}>{end}</View> : null}
    </View>
  );
}

/**
 * السطح: بيطلع من الخلفية بالنور والعمق، من غير أي حدود.
 * الفصل بين الأقسام بالمساحة والظل الخفيف، مش بخط.
 */
export function Card({
  children, plain, style, padded = true,
}: {
  children: React.ReactNode;
  plain?: boolean;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}) {
  /* مفيش كارت مقفول: قسم عايم على الخلفية، الفصل بخط شعري ومساحة */
  const { c, space } = useTheme();
  return (
    <View
      style={[
        {
          paddingVertical: padded ? space.lg : 0,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: c.line,
        },
        plain ? null : { paddingHorizontal: 0 },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** سطح كبير: مسطّح، بياخد الأطفال بس */
export function Surface({
  children, style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  corner?: number;
}) {
  const { space } = useTheme();
  return <View style={[{ paddingVertical: space.md }, style]}>{children}</View>;
}

/** حاوية الهيرو — الشاشة بترسم المحتوى، مفيش كارت ملون */
export function HeroCard({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ alignItems: 'center' }, style]}>{children}</View>;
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
    variant === 'primary' ? c.accent : variant === 'quiet' ? 'transparent' : variant === 'danger' ? c.danger : c.line;
  const fg = variant === 'primary' ? c.onAccent : variant === 'danger' ? c.danger : c.ink;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        {
          minHeight: small ? 44 : 56,
          paddingHorizontal: small ? space.lg : space.xxl,
          borderRadius: 999,
          borderWidth: variant === 'quiet' ? 0 : 1,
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
        variant === 'default' ? { shadowColor: '#16333B', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 1 } : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
          <Text style={{ color: fg, fontSize: small ? 14 : 17, fontWeight: '700' }}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

/** شيبس التصنيف: مربع أيقونة بلون البند */
export function CatChip({
  categoryId, icon, size = 38,
}: { categoryId: string; icon: keyof typeof Ionicons.glyphMap; size?: number }) {
  const { cat, dark } = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: 999,
        backgroundColor: dark ? 'rgba(255,255,255,0.07)' : '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#0B1A14',
        shadowOpacity: dark ? 0 : 0.10,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        elevation: dark ? 0 : 2,
      }}
    >
      <Ionicons name={icon} size={Math.round(size * 0.44)} color={cat(categoryId)} />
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
        minHeight: 40,
        paddingHorizontal: space.lg,
        borderRadius: radius.pill,
        backgroundColor: active ? c.ink : 'rgba(11,13,12,0.05)',
        justifyContent: 'center',
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <Text style={{ color: active ? c.onAccent : c.ink2, fontSize: type.small, fontWeight: active ? '700' : '500' }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options, value, onChange,
}: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const { c, radius, space, type, dark } = useTheme();
  return (
    <LiquidGlass
      corner={23}
      intensity={22}
      tint={dark ? 'rgba(28,14,6,0.25)' : 'rgba(255,246,228,0.34)'}
      style={{ height: 46 }}
    >
    <View
      style={{
        flexDirection: 'row',
        padding: 3,
        gap: 3,
        height: 46,
        borderRadius: 23,
      }}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityLabel={o.label}
            accessibilityState={{ selected: on }}
            style={{
              flex: 1,
              minHeight: 40,
              borderRadius: 999,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? (dark ? 'rgba(255,255,255,0.12)' : '#FFFFFF') : 'transparent',
            }}
          >
            <Text
              style={{
                color: on ? c.ink : c.ink2,
                fontSize: type.small,
                fontWeight: on ? '700' : '600',
                opacity: on ? 1 : 0.7,
              }}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
    </LiquidGlass>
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
        height: 2,
        borderRadius: radius.pill,
        backgroundColor: c.line,
        overflow: 'hidden',
        marginTop: 10,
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

/**
 * المفتاح: مسار واحد والقرص جواه. مش بنستخدم RNSwitch لأن الويب بيرسمه
 * مسار وقرص منفصلين، فاللي بنشوفه في الفحص لازم يكون هو اللي بيشتغل على الموبايل.
 */
export function Toggle({
  value, onChange, label,
}: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const { c, dark } = useTheme();
  const W = 52;
  const H = 32;
  const T = 26;
  const pad = (H - T) / 2;
  /* left مش translateX: translateX بيتقلب مع الاتجاه على الموبايل وبيسيب الويب،
     وده اللي كان بيخلي القرص بره المسار. left فيزيائي على الاتنين. */
  const shift = React.useRef(new Animated.Value(value ? W - T - pad : pad)).current;
  React.useEffect(() => {
    Animated.timing(shift, {
      toValue: value ? W - T - pad : pad, duration: 160, useNativeDriver: false,
    }).start();
  }, [value, shift, W, T, pad]);
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      style={{ width: W, height: H, justifyContent: 'center' }}
    >
      <View
        style={{
          width: W, height: H, borderRadius: 999,
          backgroundColor: value ? c.accent : (dark ? 'rgba(255,255,255,0.16)' : c.line2),
        }}
      />
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: shift,
          width: T, height: T, borderRadius: 999,
          backgroundColor: value ? c.onAccent : (dark ? '#F2F4F1' : '#FFFFFF'),
        }}
      />
    </Pressable>
  );
}
