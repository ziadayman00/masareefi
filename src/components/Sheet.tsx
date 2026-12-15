import React from 'react';
import {
  KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { Button } from '../ui';

/**
 * شيت بيطلع من تحت: هيدر ثابت، جسم بيسكرول لوحده، وفوتر بيحجز مساحته.
 * كده مفيش خانة بتتقطع ورا الفوتر مهما كان طول المحتوى.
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

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(16,24,40,0.42)' }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="إغلاق" />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View
            style={{
              backgroundColor: c.surface,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              borderTopWidth: 1,
              borderColor: c.line,
              maxHeight: '92%',
            }}
          >
            <View style={{ paddingHorizontal: space.xl, paddingTop: space.md }}>
              <View
                style={{
                  width: 40,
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
                    color: c.muted,
                    fontSize: type.small,
                    marginTop: space.xs,
                    marginBottom: space.lg,
                    textAlign: 'right',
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
                  borderTopColor: c.line,
                  paddingHorizontal: space.xl,
                  paddingTop: space.md,
                  paddingBottom: space.md + insets.bottom,
                  backgroundColor: c.surface,
                }}
              >
                {footer}
              </View>
            ) : (
              <View style={{ height: space.lg + insets.bottom }} />
            )}
          </View>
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
