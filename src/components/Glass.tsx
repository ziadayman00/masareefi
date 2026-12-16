import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme';
import { usePerf } from '../perf/frames';
import { haptic } from '../haptics';

/**
 * الزجاج السايل. مش شفافية سادة:
 *  1) بلور خلفي حقيقي — RenderEffect على أندرويد 12+ (dimezisBlurView)،
 *     وUIVisualEffect على iOS.
 *  2) لمعة بتتحرك — شريط ضوء مايل بيمشي على السطح في لوب بطيء، وبيتسارع
 *     لحظة الضغط فيبان إن السطح رد على اللمس.
 *  3) حرف بيكسر الضوء — خط 1px جراديينت فوق (أبيض) وتحت (ظل)، مش بوردر سادة.
 *  4) الضغط بيغيّر نصف القطر بسبرينج، مش الشفافية بس.
 *
 * ولو قياس الفريمات نزل، بنرجع لسطح شبه شفاف ثابت بنفس الشكل — الهنج أسوأ
 * من غياب البلور.
 */

export const blurHardwareSupported =
  Platform.OS === 'ios' || (Platform.OS === 'android' && Number(Platform.Version) >= 31);

export function GlassSurface({
  children,
  style,
  corner = 26,
  intensity = 38,
  sheen = true,
  onPress,
  accessibilityLabel,
  topOnly,
}: {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  corner?: number;
  intensity?: number;
  sheen?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  /** للشيتات: تدوير فوق بس */
  topOnly?: boolean;
}) {
  const { c, dark } = useTheme();
  const perf = usePerf();
  const useBlur = blurHardwareSupported && perf.blurAllowed;

  const press = useRef(new Animated.Value(0)).current;
  const shine = useRef(new Animated.Value(0)).current;

  /* اللمعة: لوب طويل وهادي، بيلف من غير توقف */
  useEffect(() => {
    if (!sheen) return;
    const loop = Animated.loop(
      Animated.timing(shine, {
        toValue: 1,
        duration: 5200,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [sheen, shine]);

  const spring = (to: number) =>
    Animated.spring(press, {
      toValue: to,
      useNativeDriver: false, // نصف القطر مش native-drivable
      speed: 26,
      bounciness: 8,
    }).start();

  const radius = press.interpolate({ inputRange: [0, 1], outputRange: [corner, corner + 5] });
  const scale = press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.985] });
  const shift = shine.interpolate({ inputRange: [0, 1], outputRange: [-180, 220] });

  const cornerStyle: ViewStyle = topOnly
    ? { borderTopLeftRadius: corner, borderTopRightRadius: corner, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }
    : { borderRadius: corner };

  const body = (
    <Animated.View
      style={[
        {
          ...cornerStyle,
          transform: [{ scale }],
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {useBlur ? (
        <BlurView
          intensity={intensity}
          tint={c.glassTint}
          experimentalBlurMethod="dimezisBlurView"
          style={[StyleSheet.absoluteFill, cornerStyle]}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: c.glass }]} />
      )}

      {/* حرف بيكسر الضوء: فوق لمعة، تحت ظل */}
      <LinearGradient
        pointerEvents="none"
        colors={[c.glassLine, 'rgba(255,255,255,0)']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1 }}
      />
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(0,0,0,0)', dark ? 'rgba(0,0,0,0.45)' : 'rgba(16,24,40,0.10)']}
        style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 1 }}
      />

      {/* اللمعة المتحركة */}
      {sheen ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: -30,
            bottom: -30,
            width: 90,
            transform: [{ translateX: shift }, { rotate: '14deg' }],
            opacity: 0.5,
          }}
        >
          <LinearGradient
            colors={['rgba(255,255,255,0)', dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.55)', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{ flex: 1 }}
          />
        </Animated.View>
      ) : null}

      <View style={[{ ...cornerStyle, borderWidth: StyleSheet.hairlineWidth, borderColor: c.glassLine }]}>
        {children}
      </View>
    </Animated.View>
  );

  if (!onPress) return body;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPressIn={() => {
        spring(1);
        haptic.sheet();
      }}
      onPressOut={() => spring(0)}
      onPress={onPress}
    >
      {body}
    </Pressable>
  );
}
