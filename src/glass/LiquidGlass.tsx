import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Canvas, Fill, Group, Image as SkImage, RuntimeShader, Shader, useImage } from '@shopify/react-native-skia';
import { captureRef } from 'react-native-view-shot';
import { useTheme } from '../theme';
import { haptic } from '../haptics';
import { liquidEffect, rimEffect, shaderStatus } from './shaders';
import { noteCapture, screenSize, setGlassDiag } from './diag';

/**
 * الزجاج السايل.
 *
 * تلات مسارات، وكل واحد بيعلن عن نفسه في شاشة التشخيص:
 *  1) shader — صورة الـ backdrop بتتلتقط مرة واحدة، والشيدر بيزح بكسلاتها
 *     عند الحرف (انكسار حقيقي) + ضباب + لمعة سبيكولار + تشتيح لوني.
 *  2) blur   — لما مفيش صورة (سطح فوق محتوى بيتحرك): بلور النظام الحقيقي
 *     (RenderEffect، أندرويد 12+) + حرف شيدر بيرسم الانكسار واللمعة.
 *  3) static — أندرويد 10/11 أو لما الشيدر مش بيترجم: سطح شبه شفاف بنفس
 *     الحرف واللمعة، من غير بلور.
 */

/**
 * التقاط واحد لكل شاشة، مش واحد لكل سطح.
 *
 * كل الأسطح على الشاشة بتصوّر نفس الحاجة: الشاشة اللي وراها. فالصورة بتتاخد
 * مرة واحدة، وأول سطح بيطلبها بيبدأ التصوير، والباقي بيستنى نفس الوعد وياخد
 * نفس الصورة. قبل كده كان كل بيل وأفاتار ودايرة بيصوّر الشاشة من أول وجديد:
 * خمس التقطات، ٤٢٨ مللي كل واحدة.
 *
 * والتصوير بنص الدقة: الشيدر بيزوّم ويعمل بلور، فالنص كفاية وبيوفّر وقت
 * الضغط والتشفير.
 */
type Shot = { uri: string; at: number };
const backdropCache = new WeakMap<object, Shot>();
const inflight = new WeakMap<object, Promise<string>>();
const CAPTURE_TTL_MS = 15000;

export const blurHardwareSupported =
  Platform.OS === 'ios' || (Platform.OS === 'android' && Number(Platform.Version) >= 31);

/**
 * البلور الأصلي بيتكسى بـ ٨ أضلاع على أندرويد: الـ BlurView بيرسم حرفه بنفسه
 * بمضلّع تقريبي، فالدواير بتطلع مثمّنة جوّه الإطار الدايري. فبنستخدمه على iOS
 * بس، وأندرويد بياخد سطح الزجاج الثابت اللي بيتقصّ من إطار الأب (دايري فعلاً).
 */
const useNativeBlurView = Platform.OS === 'ios' && blurHardwareSupported;

export function LiquidGlass({
  children,
  style,
  corner = 26,
  intensity = 38,
  sheen = true,
  onPress,
  accessibilityLabel,
  captureTarget,
  captureKey,
  tint,
}: {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  corner?: number;
  intensity?: number;
  sheen?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  /** الـ view اللي بيتصوّر كـ backdrop (الشيت بياخد محتوى الشاشة اللي وراه) */
  captureTarget?: React.RefObject<React.ComponentRef<typeof View> | null>;
  /** لما بيتغير بيتعمل التقاط جديد */
  captureKey?: string | number;
  /** لون الزجاج في المسار الثابت (ويب / أندرويد قديم) بدل الأبيض السادة */
  tint?: string;
}) {
  const { c, dark } = useTheme();
  const box = useRef<React.ComponentRef<typeof View> | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [origin, setOrigin] = useState({ x: 0, y: 0 });
  const [uri, setUri] = useState<string | null>(null);
  const [pressAmt, setPressAmt] = useState(0);
  const [pressAt, setPressAt] = useState({ x: 0, y: 0 });
  const press = useRef(new Animated.Value(0)).current;
  const shine = useRef(new Animated.Value(0)).current;
  const shaders = useMemo(() => shaderStatus(), []);
  const liquid = useMemo(() => liquidEffect(), []);
  const rim = useMemo(() => rimEffect(), []);
  const image = useImage(uri);
  const screen = useMemo(() => screenSize(), []);

  useEffect(() => {
    setGlassDiag({
      shaderOk: shaders.liquid && shaders.rim,
      shaderError: shaders.error,
      liquidOk: shaders.liquid,
      rimOk: shaders.rim,
      liquidError: shaders.liquidError,
      rimError: shaders.rimError,
      blurSupported: blurHardwareSupported,
      screen: `${screen.w}×${screen.h}`,
    });
  }, [shaders, screen]);

  /* التقاط الـ backdrop: مرة واحدة لكل شاشة، ومشتركة بين كل أسطحها */
  useEffect(() => {
    const target = captureTarget?.current;
    if (!target) return;
    let alive = true;

    const cached = backdropCache.get(target);
    if (cached && Date.now() - cached.at < CAPTURE_TTL_MS) {
      setUri(cached.uri);
      return;
    }

    const grab = captureRef as unknown as (r: unknown, o?: object) => Promise<string>;
    let pending = inflight.get(target);
    if (!pending) {
      const t0 = Date.now();
      const box0 = screenSize();
      pending = grab(target, {
        format: 'jpg',
        quality: 0.5,
        result: 'data-uri',
        width: Math.round(box0.w * 0.5),
        height: Math.round(box0.h * 0.5),
      })
        .then((data) => {
          noteCapture(true, Date.now() - t0, Math.round((data.length * 3) / 4));
          backdropCache.set(target, { uri: data, at: Date.now() });
          return data;
        })
        .catch((e) => {
          noteCapture(false, Date.now() - t0, 0);
          setGlassDiag({ shaderError: `capture: ${String(e)}` });
          return '';
        })
        .finally(() => {
          inflight.delete(target);
        });
      inflight.set(target, pending);
    }

    pending.then((data) => {
      if (alive && data) setUri(data);
    });

    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [captureTarget, captureKey]);

  useEffect(() => {
    if (!sheen) return;
    const loop = Animated.loop(
      Animated.timing(shine, { toValue: 1, duration: 5200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [sheen, shine]);

  const springTo = useCallback(
    (to: number) => {
      Animated.spring(press, { toValue: to, useNativeDriver: false, speed: 24, bounciness: 7 }).start();
      setPressAmt(to);
    },
    [press],
  );

  const radius = press.interpolate({ inputRange: [0, 1], outputRange: [corner, corner + 5] });
  const scale = press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.985] });
  const shift = shine.interpolate({ inputRange: [0, 1], outputRange: [-180, 260] });

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ w: Math.round(width), h: Math.round(height) });
    requestAnimationFrame(() => {
      box.current?.measureInWindow((x, y) => setOrigin({ x: Math.round(x), y: Math.round(y) }));
    });
  };

  const frozen = !!(image && size.w > 0 && liquid);
  const tier = frozen ? 'shader' : useNativeBlurView && shaders.rim ? 'blur' : 'static';

  useEffect(() => {
    setGlassDiag({ tier });
  }, [tier]);

  const uniformsLiquid = useMemo(
    () => ({
      origin: [origin.x, origin.y],
      size: [size.w, size.h],
      radius: corner,
      refr: 16,
      blurAmt: 3.2,
      press: [origin.x + (pressAt.x || size.w / 2), origin.y + (pressAt.y || size.h / 2)],
      pressAmt,
      light: [-0.55, -0.83],
    }),
    [origin, size, corner, pressAt, pressAmt],
  );

  const uniformsRim = useMemo(
    () => ({
      size: [Math.max(1, size.w), Math.max(1, size.h)],
      radius: corner,
      press: [pressAt.x || size.w / 2, pressAt.y || size.h / 2],
      pressAmt,
      light: [-0.55, -0.83],
      tint: dark ? [0.11, 0.15, 0.2] : [1, 1, 1],
      alpha: dark ? 0.5 : 0.34,
    }),
    [size, corner, pressAt, pressAmt, dark],
  );

  const body = (
    <Animated.View
      ref={box}
      onLayout={onLayout}
      style={[
        /* أرضية أمان: لو الشيدر أو الالتقاط فشل على جهاز، السطح يفضل زجاج
           ثابت بلون الثيم بدل ما يبان فاضي أو أسود */
        { borderRadius: radius, transform: [{ scale }], overflow: 'hidden', backgroundColor: tint ?? c.glass },
        style,
      ]}
    >
      {/* ١) الأساس */}
      {frozen && image && liquid ? (
        <Canvas style={StyleSheet.absoluteFill}>
          <Group transform={[{ translateX: -origin.x }, { translateY: -origin.y }]}>
            <SkImage image={image} x={0} y={0} width={screen.w} height={screen.h} fit="cover">
              <RuntimeShader source={liquid} uniforms={uniformsLiquid} />
            </SkImage>
          </Group>
        </Canvas>
      ) : useNativeBlurView ? (
        <BlurView
          intensity={intensity}
          tint={c.glassTint}
          experimentalBlurMethod="dimezisBlurView"
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <>
          <View style={[StyleSheet.absoluteFill, { backgroundColor: tint ?? c.glass }]} />
          {/* لمعة زجاج ثابتة: ضوء من فوق بيتلاشى لتحت، عشان السطح يقرا زجاج مش شريحة سادة */}
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(255,255,255,0.40)', 'rgba(255,255,255,0.16)', 'rgba(255,255,255,0.04)']}
            locations={[0, 0.55, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        </>
      )}

      {/* ٢) حرف الشيدر فوق أي مسار */}
      {size.w > 0 && rim ? (
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
          <Fill>
            <Shader source={rim} uniforms={uniformsRim} />
          </Fill>
        </Canvas>
      ) : null}

      {/* ٣) لمعة بتمشي */}
      {sheen ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute', top: -30, bottom: -30, width: 90,
            transform: [{ translateX: shift }, { rotate: '14deg' }], opacity: 0.45,
          }}
        >
          <View style={{ flex: 1, backgroundColor: dark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.35)' }} />
        </Animated.View>
      ) : null}

      <View
        style={{
          borderRadius: corner,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: c.glassLine,
        }}
      >
        {children}
      </View>
    </Animated.View>
  );

  if (!onPress) return body;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPressIn={(e) => {
        const { locationX, locationY } = e.nativeEvent;
        setPressAt({ x: locationX, y: locationY });
        springTo(1);
        haptic.sheet();
      }}
      onPressOut={() => springTo(0)}
      onPress={onPress}
    >
      {body}
    </Pressable>
  );
}
