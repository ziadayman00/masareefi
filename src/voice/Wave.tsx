import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * الموجة: أعمدة بتتحرك بمستوى الصوت الحقيقي من المايك (‎-2 لـ 10)،
 * مش أنيميشن وهمي. كل عمود ليه قيمة Animated بتتحدّث على الـ native thread،
 * فالتحديث سلس من غير ما يشغل الـ JS في كل فريم.
 */

const BARS = 27;

export function Wave({
  level,
  active,
  height = 64,
  color,
}: {
  level: number;
  active: boolean;
  height?: number;
  color?: string;
}) {
  const { c } = useTheme();
  const vals = useRef(
    Array.from({ length: BARS }, () => new Animated.Value(0.06)),
  ).current;

  /* آخر ٩ قراءات، عشان العمود يبان كأنه تاريخ مش رقم واحد */
  const history = useRef<number[]>(Array(BARS).fill(-2));

  useEffect(() => {
    const next = (Math.max(0, Math.min(1, (level + 2) / 12)) || 0);
    const h = history.current;
    h.push(active ? next : 0);
    if (h.length > BARS) h.shift();
    vals.forEach((v, i) => {
      // العمود الأوسط أعلى، وبينزل على الأطراف
      const shape = 1 - Math.abs(i - (BARS - 1) / 2) / ((BARS - 1) / 2);
      /* السكات مش خط مسطّح: موجة هادية بأطوال مختلفة عشان متبقاش مربعات متساوية */
      const idleShape = 0.16 + 0.34 * shape * (0.45 + 0.55 * Math.abs(Math.sin(i * 1.7)));
      const target = active ? 0.08 + h[i] * (0.45 + 0.55 * shape) : idleShape;
      Animated.spring(v, {
        toValue: Math.max(0.06, Math.min(1, target)),
        useNativeDriver: true,
        speed: 22,
        bounciness: 4,
      }).start();
    });
  }, [level, active, vals]);

  /* نبضة هادية وقت السكات عشان يبان إن الشاشة شغالة */
  const idle = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(idle, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(idle, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [idle]);

  const barColor = color ?? c.accent;
  const bars = useMemo(() => vals, [vals]);

  return (
    <View style={{ height, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
      {bars.map((v, i) => (
        <Animated.View
          key={i}
          style={{
            width: 2.5,
            height,
            borderRadius: 999,
            backgroundColor: barColor,
            opacity: (() => {
              const shape = 1 - Math.abs(i - (BARS - 1) / 2) / ((BARS - 1) / 2);
              return 0.06 + 0.94 * Math.pow(shape, 1.35);
            })(),
            transform: [{ scaleY: v }],
          }}
        />
      ))}
    </View>
  );
}
