import React, { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ConfirmSheet, Sheet } from '../components/Sheet';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { activeCategories, firstCategoryId } from '../domain/selectors';
import { curSym, fmt, fmtInput, toMinor } from '../domain/format';
import type { RecurringTransaction, TxType } from '../domain/types';
import { Button, Field, Input, Segmented, Toggle } from '../ui';
import { requestReminderPermission, syncRecurringNotifications } from '../notifications/recurring';

export function RecurringSection() {
  const { c, space, type } = useTheme();
  const {
    state, ready, addRecurringTransaction, updateRecurringTransaction,
    removeRecurringTransaction, showStatus, play,
  } = useStore();
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const rules = state.recurringTransactions ?? [];
  const editing = rules.find((rule) => rule.id === editingId) ?? null;

  useEffect(() => {
    if (!ready) return;
    void syncRecurringNotifications(rules);
  }, [ready, rules]);

  const toggleReminder = async (rule: RecurringTransaction, enabled: boolean) => {
    if (enabled && !(await requestReminderPermission())) {
      showStatus(Platform.OS === 'web'
        ? 'التذكيرات الشهرية متاحة على تطبيق أندرويد وiOS فقط'
        : 'اسمح بإشعارات مصاريفي من إعدادات الجهاز عشان يوصلك التذكير');
      return;
    }
    updateRecurringTransaction(rule.id, { enabled });
  };

  const saveRule = async (values: Omit<RecurringTransaction, 'id' | 'createdAt'>) => {
    let enabled = values.enabled;
    if (enabled && !(await requestReminderPermission())) enabled = false;
    const next = { ...values, enabled };
    if (editing) updateRecurringTransaction(editing.id, next);
    else addRecurringTransaction(next);
    setFormOpen(false);
    play('save');
    showStatus(enabled || !values.enabled
      ? (editing ? 'اتحفظ التذكير' : 'اتضاف التذكير')
      : Platform.OS === 'web'
        ? 'اتحفظت العملية؛ التذكيرات الشهرية متاحة على تطبيق أندرويد وiOS فقط'
        : 'اتحفظ من غير تذكير؛ فعّل الإشعارات من إعدادات الجهاز');
  };

  return (
    <>
      <View style={{ marginTop: space.xxxl }}>
        <Text style={{ color: c.muted, fontSize: type.tiny, fontWeight: '700', marginBottom: space.xs }}>
          العمليات المتكررة
        </Text>
        <View style={{ paddingHorizontal: space.lg, borderRadius: 20, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line }}>
          <Text style={{ color: c.muted, fontSize: type.tiny, lineHeight: 21, paddingTop: space.md }}>
            حدّد فاتورة أو دخلًا يتكرر كل شهر. التذكير يفتح عملية جاهزة للمراجعة؛ مش هيتسجل أي مبلغ تلقائيًا. التذكيرات متاحة على تطبيق أندرويد وiOS.
          </Text>
          {rules.length === 0 ? (
            <Text style={{ color: c.ink2, fontSize: type.small, textAlign: 'center', paddingVertical: space.xl }}>
              لسه مفيش عمليات متكررة.
            </Text>
          ) : rules.map((rule, index) => {
            const category = state.categories.find((item) => item.id === rule.categoryId)?.name ?? 'تصنيف';
            return (
              <View
                key={rule.id}
                style={{
                  minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: space.sm,
                  borderTopWidth: index === 0 ? 0 : 1, borderTopColor: c.line,
                }}
              >
                <Pressable
                  onPress={() => { setEditingId(rule.id); setFormOpen(true); }}
                  accessibilityRole="button"
                  accessibilityLabel={`تعديل ${rule.title}`}
                  style={{ flex: 1, minWidth: 0, paddingVertical: space.sm }}
                >
                  <Text numberOfLines={1} style={{ color: c.ink, fontSize: type.bodySm, fontWeight: '700' }}>{rule.title}</Text>
                  <Text numberOfLines={1} style={{ color: c.muted, fontSize: type.tiny, marginTop: 3 }}>
                    {`${fmt(rule.amount)} ${curSym(state.settings.currency)} · ${category} · يوم ${rule.dayOfMonth} الساعة ${String(rule.hour).padStart(2, '0')}:00`}
                  </Text>
                </Pressable>
                <Toggle label={`تذكير ${rule.title}`} value={rule.enabled} onChange={(enabled) => void toggleReminder(rule, enabled)} />
                <Pressable
                  onPress={() => setDeleteId(rule.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`احذف ${rule.title}`}
                  hitSlop={6}
                  style={{ width: 36, height: 40, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Ionicons name="trash-outline" size={17} color={c.muted} />
                </Pressable>
              </View>
            );
          })}
          <Button
            title="أضف عملية متكررة"
            block
            small
            onPress={() => { setEditingId(null); setFormOpen(true); }}
            style={{ marginTop: space.sm, marginBottom: space.md }}
          />
        </View>
      </View>

      <RecurringForm
        visible={formOpen}
        rule={editing}
        onClose={() => setFormOpen(false)}
        onSave={saveRule}
      />
      <ConfirmSheet
        visible={!!deleteId}
        title="تحذف العملية المتكررة؟"
        body="هيتوقف تذكيرها، والعمليات اللي اتسجلت قبل كده هتفضل في سجلّك."
        okLabel="احذفها"
        danger
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) removeRecurringTransaction(deleteId);
          setDeleteId(null);
          showStatus('اتحذفت العملية المتكررة');
        }}
      />
    </>
  );
}

function RecurringForm({
  visible, rule, onClose, onSave,
}: {
  visible: boolean;
  rule: RecurringTransaction | null;
  onClose: () => void;
  onSave: (rule: Omit<RecurringTransaction, 'id' | 'createdAt'>) => void;
}) {
  const { c, space, type } = useTheme();
  const { state } = useStore();
  const [title, setTitle] = useState('');
  const [txType, setTxType] = useState<TxType>('expense');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [day, setDay] = useState('1');
  const [hour, setHour] = useState('9');
  const [enabled, setEnabled] = useState(true);
  const [error, setError] = useState('');
  const categories = activeCategories(state, txType);
  const currency = curSym(state.settings.currency);

  useEffect(() => {
    if (!visible) return;
    setTitle(rule?.title ?? '');
    setTxType(rule?.type ?? 'expense');
    setAmount(rule ? fmtInput(rule.amount) : '');
    setCategoryId(rule?.categoryId ?? firstCategoryId(state, rule?.type ?? 'expense'));
    setDay(String(rule?.dayOfMonth ?? Math.min(28, new Date().getDate())));
    setHour(String(rule?.hour ?? 9));
    setEnabled(rule?.enabled ?? true);
    setError('');
  }, [visible, rule?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = () => {
    const trimmed = title.trim();
    const minor = toMinor(amount);
    const dayOfMonth = Number(day);
    const reminderHour = Number(hour);
    if (!trimmed) return setError('اكتب اسم العملية.');
    if (!minor || minor <= 0) return setError('اكتب مبلغًا أكبر من صفر.');
    if (!categoryId || !categories.some((cat) => cat.id === categoryId)) return setError('اختار تصنيفًا نشطًا.');
    if (!Number.isInteger(dayOfMonth) || dayOfMonth < 1 || dayOfMonth > 28) return setError('اختار يومًا من 1 لـ28 عشان التذكير يشتغل كل شهر.');
    if (!Number.isInteger(reminderHour) || reminderHour < 0 || reminderHour > 23) return setError('اكتب ساعة من 0 لـ23.');
    setError('');
    onSave({
      title: trimmed,
      type: txType,
      amount: minor,
      categoryId,
      dayOfMonth,
      hour: reminderHour,
      enabled,
    });
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={rule ? 'تعديل عملية متكررة' : 'عملية متكررة جديدة'}
      subtitle="التذكير شهري. راجع البيانات قبل تسجيل كل عملية."
      footer={<Button title={rule ? 'احفظ التعديل' : 'احفظ العملية'} variant="primary" block onPress={save} />}
    >
      <Field label="اسم العملية">
        <Input value={title} onChangeText={setTitle} placeholder="مثلاً: الإيجار أو المرتب" />
      </Field>
      <Segmented<TxType>
        value={txType}
        onChange={(next) => {
          setTxType(next);
          setCategoryId(firstCategoryId(state, next));
        }}
        options={[{ value: 'expense', label: 'مصروف' }, { value: 'income', label: 'دخل' }]}
      />
      <View style={{ height: space.lg }} />
      <Field label={`المبلغ (${currency})`}>
        <Input big value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0" />
      </Field>
      <Field label="التصنيف">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {categories.map((category) => (
            <Pressable
              key={category.id}
              onPress={() => setCategoryId(category.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: categoryId === category.id }}
              style={{ paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: 999, backgroundColor: categoryId === category.id ? c.ink : c.surface2 }}
            >
              <Text style={{ color: categoryId === category.id ? c.onAccent : c.ink2, fontSize: type.small }}>{category.name}</Text>
            </Pressable>
          ))}
        </View>
      </Field>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Field label="يوم الشهر (1–28)">
            <Input value={day} onChangeText={setDay} keyboardType="number-pad" />
          </Field>
        </View>
        <View style={{ flex: 1 }}>
          <Field label="ساعة التذكير (0–23)">
            <Input value={hour} onChangeText={setHour} keyboardType="number-pad" />
          </Field>
        </View>
      </View>
      <View style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.ink, fontSize: type.bodySm, fontWeight: '600' }}>تذكير شهري</Text>
          <Text style={{ color: c.muted, fontSize: type.tiny, marginTop: 3 }}>مش هيتسجل المبلغ تلقائيًا</Text>
        </View>
        <Toggle label="تذكير شهري" value={enabled} onChange={setEnabled} />
      </View>
      {error ? <Text style={{ color: c.danger, fontSize: type.tiny, marginBottom: space.md }}>{error}</Text> : null}
    </Sheet>
  );
}
