import React, { useEffect, useRef } from 'react';
import {
  Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { Button } from '../ui';
import { GlassSurface } from './Glass';
import { haptic } from '../haptics';

/**
 * شيت بيطلع من تحت: زجاج حقيقي فوق المحتوى، هيدر ثابت، جسم بيسكرول
 * لوحده، وفوتر بيحجز مساحته. الحركة سبرينج مش انزلاق خطي.
 */
export function Sheet({
  visible, onClose, children, footer, title, subtitle,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  title?: string;
  subtitle?: string;
}) {
  const { c, space, radius, type } = useTheme();
  const insets = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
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
      <View style={{ flex: 1, backgroundColor: c.scrim }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="إغلاق" />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Animated.View style={{ transform: [{ translateY }], opacity: anim }}>
            <GlassSurface corner={radius.xl} intensity={30} topOnly>
              <View style={{ maxHeight: '92%' }}>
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
                  style={{ paddingHorizontal: space.xl }}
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
            </GlassSurface>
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
