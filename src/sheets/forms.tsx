import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Sheet, ConfirmSheet } from '../components/Sheet';
import { DateStepper } from '../components/Chrome';
import { Button, Chip, Field, Input, Segmented } from '../ui';
import { useTheme } from '../theme';
import { useStore } from '../store';
import { curSym, dayLabel, fmt, fmtInput, isoOf, parseISO, toMinor, todayISO } from '../domain/format';
import { activeCategories, categoryName, firstCategoryId, savingsCategoryId } from '../domain/selectors';
import type { TxType } from '../domain/types';
import { thisPeriod } from '../domain/period';
import { monthLabel } from '../domain/format';

function shiftDate(iso: string, delta: number): string {
  const d = parseISO(iso);
  d.setDate(d.getDate() + delta);
  return isoOf(d);
}

/* ============================ عملية (إضافة/تعديل) ============================ */

export function TransactionForm({
  visible, txId, presetType, recurringId, onClose,
}: {
  visible: boolean;
  txId?: string | null;
  presetType?: TxType;
  recurringId?: string | null;
  onClose: () => void;
}) {
  const { space } = useTheme();
  const { state, addTransaction, updateTransaction, removeTransaction, play, showStatus } = useStore();
  const existing = txId ? state.transactions.find((t) => t.id === txId) : null;
  const recurring = recurringId ? state.recurringTransactions.find((rule) => rule.id === recurringId) : null;

  const [type, setType] = useState<TxType>(existing?.type ?? recurring?.type ?? presetType ?? 'expense');
  const [amount, setAmount] = useState(existing ? fmtInput(existing.amount) : recurring ? fmtInput(recurring.amount) : '');
  const [categoryId, setCategoryId] = useState<string | null>(
    existing?.categoryId ?? recurring?.categoryId ?? firstCategoryId(state, existing?.type ?? recurring?.type ?? presetType ?? 'expense'),
  );
  const [note, setNote] = useState(existing?.note ?? recurring?.title ?? '');
  const [date, setDate] = useState(existing?.date ?? todayISO());
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // إعادة التهيئة كل مرة يتفتح الشيت
  useEffect(() => {
    if (!visible) return;
    const tx = txId ? state.transactions.find((t) => t.id === txId) : null;
    const recurringTx = recurringId ? state.recurringTransactions.find((rule) => rule.id === recurringId) : null;
    setType(tx?.type ?? recurringTx?.type ?? presetType ?? 'expense');
    setAmount(tx ? fmtInput(tx.amount) : recurringTx ? fmtInput(recurringTx.amount) : '');
    setCategoryId(tx?.categoryId ?? recurringTx?.categoryId ?? firstCategoryId(state, tx?.type ?? recurringTx?.type ?? presetType ?? 'expense'));
    setNote(tx?.note ?? recurringTx?.title ?? '');
    setDate(tx?.date ?? todayISO());
    setError('');
    setConfirmDelete(false);
  }, [visible, txId, presetType, recurringId]); // eslint-disable-line react-hooks/exhaustive-deps

  const cats = activeCategories(state, type);

  const save = () => {
    const minor = toMinor(amount);
    if (!minor || minor <= 0) {
      setError('اكتب مبلغ أكبر من صفر.');
      return;
    }
    if (!categoryId) {
      setError('اختار تصنيف.');
      return;
    }
    if (existing) {
      updateTransaction(existing.id, { type, amount: minor, categoryId, note: note.trim(), date });
      showStatus('اتعدّلت');
    } else {
      addTransaction({ type, amount: minor, categoryId, note: note.trim(), date, goalId: null });
      showStatus('اتسجلت');
    }
    play('save');
    onClose();
  };

  return (
    <>
      <Sheet
        visible={visible}
        onClose={onClose}
        title={existing ? 'تعديل عملية' : 'عملية جديدة'}
        subtitle={existing ? 'عدّل أي حاجة واحفظ.' : 'المبلغ والتصنيف بس، والباقي اختياري.'}
        footer={
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            {existing ? (
              <View style={{ flex: 1 }}>
                <Button title="امسح" variant="danger" block onPress={() => setConfirmDelete(true)} />
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              <Button title={existing ? 'احفظ التعديل' : 'احفظ'} variant="primary" block onPress={save} />
            </View>
          </View>
        }
      >
        <Segmented<TxType>
          value={type}
          onChange={(v) => {
            setType(v);
            const cat = state.categories.find((x) => x.id === categoryId);
            if (!cat || cat.kind !== v || cat.archived) setCategoryId(firstCategoryId(state, v));
          }}
          options={[
            { value: 'expense', label: 'مصروف' },
            { value: 'income', label: 'دخل' },
          ]}
        />
        <View style={{ height: space.lg }} />
        <Field label={`المبلغ (${curSym(state.settings.currency)})`}>
          <Input
            big
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder="0"
            accessibilityLabel="المبلغ"
          />
        </Field>
        <Field label="التصنيف">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {cats.map((cat) => (
              <Chip
                key={cat.id}
                label={cat.name}
                active={categoryId === cat.id}
                onPress={() => {
                  setCategoryId(cat.id);
                  setError('');
                }}
              />
            ))}
          </View>
        </Field>
        <Field label="ملاحظة (اختياري)">
          <Input value={note} onChangeText={setNote} placeholder="مثلاً: مشاوير الشغل" />
        </Field>
        <Field label="التاريخ">
          <DateStepper
            label={dayLabel(date)}
            onPrev={() => setDate(shiftDate(date, -1))}
            onNext={() => setDate(shiftDate(date, 1))}
          />
        </Field>
        {error ? <Text style={{ color: '#B42318', marginBottom: space.md }}>{error}</Text> : null}
      </Sheet>

      <ConfirmSheet
        visible={confirmDelete}
        title="تمسح العملية؟"
        body={existing ? `${categoryName(state, existing.categoryId)} · ${fmt(existing.amount)} ${curSym(state.settings.currency)} · ${dayLabel(existing.date)}` : ''}
        okLabel="امسح"
        danger
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          if (existing) removeTransaction(existing.id);
          setConfirmDelete(false);
          onClose();
        }}
      />
    </>
  );
}

/* ============================ هدف ============================ */

export function GoalForm({
  visible, goalId, onClose,
}: { visible: boolean; goalId?: string | null; onClose: () => void }) {
  const { space } = useTheme();
  const { state, addGoal, updateGoal, removeGoal, play, showStatus } = useStore();
  const goal = goalId ? state.goals.find((g) => g.id === goalId) : null;

  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setName(goal?.name ?? '');
    setTarget(goal?.target ? fmtInput(goal.target) : '');
    setError('');
    setConfirmDelete(false);
  }, [visible, goalId]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('اكتب اسم الهدف.');
      return;
    }
    const minor = toMinor(target) ?? 0;
    if (goal) updateGoal(goal.id, { name: trimmed, target: minor });
    else addGoal(trimmed, minor);
    play('save');
    showStatus(goal ? 'اتحفظ' : 'الهدف جاهز');
    onClose();
  };

  return (
    <>
      <Sheet
        visible={visible}
        onClose={onClose}
        title={goal ? 'تعديل الهدف' : 'هدف جديد'}
        subtitle="الهدف حاجة بتجمع لها، زي لابتوب أو سفر أو احتياطي."
        footer={
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            {goal ? (
              <View style={{ flex: 1 }}>
                <Button title="امسح الهدف" variant="danger" block onPress={() => setConfirmDelete(true)} />
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              <Button title={goal ? 'احفظ' : 'اعمل الهدف'} variant="primary" block onPress={save} />
            </View>
          </View>
        }
      >
        <Field label="اسم الهدف">
          <Input value={name} onChangeText={setName} placeholder="مثلاً: لابتوب" />
        </Field>
        <Field label={`المبلغ المستهدف (${curSym(state.settings.currency)}، اختياري)`}>
          <Input
            value={target}
            onChangeText={setTarget}
            keyboardType="decimal-pad"
            placeholder="0"
            style={{ writingDirection: 'ltr' }}
          />
        </Field>
        {error ? <Text style={{ color: '#B42318', marginBottom: space.md }}>{error}</Text> : null}
      </Sheet>

      <ConfirmSheet
        visible={confirmDelete}
        title="تمسح الهدف؟"
        body="العمليات اللي اتعملت عليه هتفضل في سجل الشهور، بس هو مش هيظهر تاني."
        okLabel="امسح"
        danger
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          if (goal) removeGoal(goal.id);
          setConfirmDelete(false);
          onClose();
        }}
      />
    </>
  );
}

/* ============================ إيداع في هدف ============================ */

export function DepositForm({
  visible, goalId, onClose,
}: { visible: boolean; goalId: string | null; onClose: () => void }) {
  const { space } = useTheme();
  const { state, addTransaction, play, showStatus } = useStore();
  const goal = goalId ? state.goals.find((g) => g.id === goalId) : null;
  const catId = savingsCategoryId(state);

  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    setAmount('');
    setDate(todayISO());
    setError('');
  }, [visible, goalId]);

  const save = () => {
    const minor = toMinor(amount);
    if (!minor || minor <= 0) {
      setError('اكتب مبلغ أكبر من صفر.');
      return;
    }
    if (!goal || !catId) return;
    addTransaction({
      type: 'expense',
      amount: minor,
      categoryId: catId,
      note: `تحويش: ${goal.name}`,
      date,
      goalId: goal.id,
    });
    play('save');
    showStatus('اتضاف للهدف');
    onClose();
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={goal ? `زوّد في ${goal.name}` : 'زوّد في الهدف'}
      subtitle={catId ? `المبلغ بيتسجل مصروف في تصنيف «${categoryName(state, catId)}»، فبيبان في حسابات الشهر.` : undefined}
      footer={<Button title="أضف للهدف" variant="primary" block onPress={save} />}
    >
      <Field label={`المبلغ (${curSym(state.settings.currency)})`}>
        <Input big value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0" />
      </Field>
      <Field label="التاريخ">
        <DateStepper
          label={dayLabel(date)}
          onPrev={() => setDate(shiftDate(date, -1))}
          onNext={() => setDate(shiftDate(date, 1))}
        />
      </Field>
      {error ? <Text style={{ color: '#B42318', marginBottom: space.md }}>{error}</Text> : null}
    </Sheet>
  );
}

/* ============================ تصنيف ============================ */

export function CategoryForm({
  visible, categoryId, kind, onClose,
}: {
  visible: boolean;
  categoryId?: string | null;
  kind: 'expense' | 'income';
  onClose: () => void;
}) {
  const { space, c, type } = useTheme();
  const { state, addCategory, renameCategory, play, showStatus } = useStore();
  const cat = categoryId ? state.categories.find((x) => x.id === categoryId) : null;

  const [name, setName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    setName(cat?.name ?? '');
    setError('');
  }, [visible, categoryId]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = () => {
    const ok = cat ? renameCategory(cat.id, name) : addCategory(name, kind);
    if (!ok) {
      setError(name.trim() ? 'فيه تصنيف بنفس الاسم.' : 'اكتب اسم.');
      return;
    }
    play('save');
    showStatus(cat ? 'اتحفظ' : 'اتضاف');
    onClose();
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={cat ? 'تعديل تصنيف' : 'تصنيف جديد'}
      subtitle={cat ? undefined : kind === 'income' ? 'تصنيف دخل' : 'تصنيف مصروف'}
      footer={<Button title={cat ? 'احفظ' : 'أضف'} variant="primary" block onPress={save} />}
    >
      <Field label="الاسم">
        <Input value={name} onChangeText={setName} placeholder="مثلاً: قهوة" autoFocus />
      </Field>
      {error ? <Text style={{ color: c.danger, fontSize: type.tiny, marginBottom: space.md }}>{error}</Text> : null}
    </Sheet>
  );
}

/* ============================ جمعية ============================ */

export function JameyaForm({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { space } = useTheme();
  const { state, addJameya, play, showStatus } = useStore();
  const period = thisPeriod(state.settings.monthStart);
  const sym = curSym(state.settings.currency);

  const [name, setName] = useState('');
  const [installment, setInstallment] = useState('');
  const [count, setCount] = useState('5');
  const [turn, setTurn] = useState('1');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    setName('');
    setInstallment('');
    setCount('5');
    setTurn('1');
    setError('');
  }, [visible]);

  const save = () => {
    const trimmed = name.trim();
    const n = parseInt(count, 10);
    const idx = parseInt(turn, 10);
    const minor = toMinor(installment) ?? 0;
    if (!trimmed) return setError('اكتب اسم الجمعية.');
    if (!minor) return setError('اكتب قيمة القسط.');
    if (!n || n < 2 || n > 30) return setError('عدد الأفراد لازم يكون من 2 لـ30.');
    if (!idx || idx < 1 || idx > n) return setError(`دورك لازم يكون من 1 لـ${n}.`);
    const members = Array.from({ length: n }, (_, i) => (i === idx - 1 ? 'أنا' : `عضو ${i + 1}`));
    addJameya({ name: trimmed, members, installment: minor, startMonth: period, myIndex: idx - 1 });
    play('save');
    showStatus('الجمعية اتعملت');
    onClose();
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="جمعية جديدة"
      subtitle={`القسط بيتحصّل كل شهر، وأول شهر ${monthLabel(period)}.`}
      footer={<Button title="اعمل الجمعية" variant="primary" block onPress={save} />}
    >
      <Field label="اسم الجمعية">
        <Input value={name} onChangeText={setName} placeholder="مثلاً: جمعية الشغل" />
      </Field>
      <Field label={`القسط الشهري (${sym})`}>
        <Input
          value={installment}
          onChangeText={setInstallment}
          keyboardType="decimal-pad"
          placeholder="0"
          style={{ writingDirection: 'ltr' }}
        />
      </Field>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Field label="عدد الأفراد">
            <Input value={count} onChangeText={setCount} keyboardType="number-pad" placeholder="5" />
          </Field>
        </View>
        <View style={{ flex: 1 }}>
          <Field label="دورك">
            <Input value={turn} onChangeText={setTurn} keyboardType="number-pad" placeholder="1" />
          </Field>
        </View>
      </View>
      {error ? <Text style={{ color: '#B42318', marginBottom: space.md }}>{error}</Text> : null}
    </Sheet>
  );
}
