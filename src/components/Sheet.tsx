import React, { useEffect, useRef } from 'react';
import {
  Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { Button } from '../ui';
import { LiquidGlass } from '../glass/LiquidGlass';
import { useBackdrop } from '../glass/backdrop';
import { haptic } from '../haptics';

/**
 * شيت بيطلع من تحت: زجاج حقيقي فوق المحتوى، هيدر ثابت، جسم بيسكرول
 * لوحده، وفوتر بيحجز مساحته. الحركة سبرينج مش انزلاق خطي.
 */
export function Sheet({
  visible, onClose, children, footer, title, subtitle, backdrop,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  title?: string;
  subtitle?: string;
  /** الشاشة اللي ورا الشيت — بتتصوّر عشان الشيدر يزح بكسلاتها */
  backdrop?: React.RefObject<React.ComponentRef<typeof View> | null>;
}) {
  const { c, dark, space, radius, type } = useTheme();
  const insets = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;
  const ctxBackdrop = useBackdrop();
  const shot = backdrop ?? ctxBackdrop;
  const { height: winH } = useWindowDimensions();
  /* أقصى ارتفاع للشيت: رقم محسوب، النسبة المئوية مش بتتحسب جوه أب ارتفاعه تلقائي */
  const cap = Math.round(winH * 0.92);

  useEffect(() => {
    /* وضع الفحص البصري: من غير حركة عشان الصورة تطلع ثابتة */
    if (Platform.OS === 'web' && typeof window !== 'undefined'
      && new URLSearchParams(window.location.search).get('anim') === '0') {
      anim.setValue(visible ? 1 : 0);
      return;
    }
    if (visible) {
      haptic.sheet();
      Animated.spring(anim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 18,
        bounciness: 6,
      }).start();
    } else {
      anim.setValue(0);
    }
  }, [visible, anim]);

  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [46, 0] });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: c.scrim, justifyContent: 'flex-end' }}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="إغلاق" />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ width: '100%', maxHeight: cap }}
        >
          <Animated.View style={{ transform: [{ translateY }], opacity: anim }}>
            <LiquidGlass corner={radius.xl} intensity={30} captureTarget={visible ? shot : undefined} captureKey={visible ? String(visible) : 'closed'}>
              <View
                style={{
                  maxHeight: cap,
                  backgroundColor: dark ? 'rgba(18,24,20,0.94)' : 'rgba(252,251,247,0.93)',
                  borderTopLeftRadius: 30,
                  borderTopRightRadius: 30,
                  paddingTop: 6,
                  overflow: 'hidden',
                }}
              >
                <View style={{ paddingHorizontal: space.xl, paddingTop: space.md }}>
                  <View
                    style={{
                      width: 44,
                      height: 4,
                      borderRadius: 999,
                      backgroundColor: c.line2,
                      alignSelf: 'center',
                      marginBottom: space.xl,
                    }}
                  />
                  {title ? (
                    <Text style={{ color: c.ink, fontSize: type.h1, fontWeight: '700', textAlign: 'right' }}>
                      {title}
                    </Text>
                  ) : null}
                  {subtitle ? (
                    <Text
                      style={{
                        color: c.ink2,
                        fontSize: type.small,
                        marginTop: space.xs,
                        marginBottom: space.lg,
                        textAlign: 'right',
                        lineHeight: 22,
                      }}
                    >
                      {subtitle}
                    </Text>
                  ) : null}
                </View>

                <ScrollView
                  style={{ paddingHorizontal: space.xl, flexShrink: 1 }}
                  contentContainerStyle={{ paddingBottom: space.lg }}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                >
                  {children}
                </ScrollView>

                {footer ? (
                  <View
                    style={{
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: c.glassLine,
                      paddingHorizontal: space.xl,
                      paddingTop: space.md,
                      paddingBottom: space.md + insets.bottom,
                    }}
                  >
                    {footer}
                  </View>
                ) : (
                  <View style={{ height: space.lg + insets.bottom }} />
                )}
              </View>
            </LiquidGlass>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

/** تأكيد بسيط بدل Alert، بنفس شكل التطبيق */
export function ConfirmSheet({
  visible, title, body, okLabel, cancelLabel, danger, onCancel, onConfirm,
}: {
  visible: boolean;
  title: string;
  body?: string;
  okLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { space } = useTheme();
  return (
    <Sheet
      visible={visible}
      onClose={onCancel}
      title={title}
      subtitle={body}
      footer={
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <View style={{ flex: 1 }}>
            <Button title={cancelLabel ?? 'إلغاء'} onPress={onCancel} block />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              title={okLabel}
              onPress={onConfirm}
              variant={danger ? 'danger' : 'primary'}
              block
            />
          </View>
        </View>
      }
    >
      <View style={{ height: space.sm }} />
    </Sheet>
  );
}
