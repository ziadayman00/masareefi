import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Sheet } from '../components/Sheet';
import { DateStepper } from '../components/Chrome';
import { Button, Chip, Field, Input, Segmented } from '../ui';
import { useTheme } from '../theme';
import { useStore } from '../store';
import { haptic } from '../haptics';
import { useSpeech } from './useSpeech';
import { applyVoiceEdit, parseSpoken } from '../domain/parse';
import { Wave } from './Wave';
import { curSym, dayLabel, fmt, fmtInput, isoOf, parseISO, toMinor, todayISO } from '../domain/format';
import { activeCategories, firstCategoryId } from '../domain/selectors';
import type { TxType } from '../domain/types';

type Mode = 'listening' | 'text' | 'confirm' | 'correct';

interface Draft {
  type: TxType;
  amount: string;
  categoryId: string | null;
  note: string;
  date: string;
  missingAmount: boolean;
}

function shiftDate(iso: string, delta: number): string {
  const d = parseISO(iso);
  d.setDate(d.getDate() + delta);
  return isoOf(d);
}

/**
 * شاشة الصوت: تفتح، تدوس، تقول، يطلع كارت التأكيد مليان، تدوس سجّل.
 * لو المايك مش متاح أو الإذن مرفوض، نفس الشاشة بتبقى كتابة بنفس السرعة.
 */
export function VoiceSheet({
  visible, onClose, onManual,
}: { visible: boolean; onClose: () => void; onManual: () => void }) {
  const { c, space, type } = useTheme();
  const { state, addTransaction, play, showStatus } = useStore();
  const speech = useSpeech();

  const [mode, setMode] = useState<Mode>('listening');
  const [transcript, setTranscript] = useState('');
  const [text, setText] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState('');
  const [said, setSaid] = useState<string | null>(null);
  const started = useRef(false);

  const goConfirm = (said: string) => {
    const parsed = parseSpoken(said, state.categories, todayISO());
    setTranscript(said);
    setDraft({
      type: parsed.type,
      amount: parsed.amount ? fmtInput(Math.round(parsed.amount * 100)) : '',
      categoryId: parsed.categoryId ?? firstCategoryId(state, parsed.type),
      note: parsed.note,
      date: parsed.date,
      missingAmount: !parsed.amount,
    });
    setMode('confirm');
    setError('');
    play('stop');
    /* كارت التأكيد ظهر: نبضة نجاح */
    haptic.success();
  };

  const begin = async () => {
    setMode('listening');
    setTranscript('');
    setText('');
    setDraft(null);
    setError('');
    await speech.start((said) => goConfirm(said));
  };

  useEffect(() => {
    if (!visible) {
      speech.abort();
      started.current = false;
      return;
    }
    if (started.current) return;
    started.current = true;
    void begin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // أي خطأ من التعرف بينقلنا للكتابة على طول
  useEffect(() => {
    if (speech.error && mode === 'listening') {
      setMode('text');
      setError(speech.error);
      play('error');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speech.error]);

  const save = () => {
    if (!draft) return;
    const minor = toMinor(draft.amount);
    if (!minor || minor <= 0) {
      setError('اكتب المبلغ الأول.');
      play('error');
      return;
    }
    if (!draft.categoryId) {
      setError('اختار تصنيف.');
      return;
    }
    addTransaction({
      type: draft.type,
      amount: minor,
      categoryId: draft.categoryId,
      note: draft.note.trim(),
      date: draft.date,
      goalId: null,
    });
    play('save');
    showStatus(`اتسجلت · ${fmt(minor)} ${curSym(state.settings.currency)}`);
    onClose();
  };

  const cats = draft ? activeCategories(state, draft.type) : [];

  /* ---------- جسم الشيت حسب الحالة ---------- */
  const body = () => {
    if (mode === 'listening' || mode === 'correct') {
      const isFix = mode === 'correct';
      return (
        <View style={{ paddingVertical: space.md }}>
          <Text style={{ color: c.ink, fontSize: type.h2, fontWeight: '700', textAlign: 'center' }}>
            {isFix ? 'قول التصحيح' : 'بسمعك…'}
          </Text>
          <Text style={{ color: c.muted, fontSize: type.tiny, textAlign: 'center', marginTop: 4, marginBottom: space.lg }}>
            {isFix ? 'مثلاً «لأ خمسين» أو «خمسين أكل»' : 'مية وعشرين مواصلات · خمسين أكل'}
          </Text>

          <Wave level={speech.level} active={speech.state === 'listening'} height={72} />

          <Text
            numberOfLines={2}
            style={{
              color: speech.interim ? c.ink : c.muted,
              fontSize: type.h2,
              fontWeight: '600',
              textAlign: 'center',
              minHeight: 52,
              marginTop: space.lg,
              lineHeight: 30,
            }}
          >
            {speech.interim || (speech.state === 'listening' ? '…' : 'مستني الصوت')}
          </Text>

          <Text style={{ color: c.muted, fontSize: 11, textAlign: 'center', marginTop: space.xs }}>
            {`محرك التعرف: ${speech.engine === 'on-device' ? 'على الجهاز' : speech.engine === 'online' ? 'خدمة النظام (نت)' : '—'}`}
            {speech.restarts > 0 ? ` · أعاد ${speech.restarts}` : ''}
          </Text>

          <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.xl }}>
            <View style={{ flex: 1 }}>
              <Button title={isFix ? 'خلاص' : 'اقفل وسجّل'} variant="primary" block onPress={() => speech.stop()} />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                title="إلغاء"
                block
                onPress={() => {
                  speech.abort();
                  setMode(isFix ? 'confirm' : 'text');
                }}
              />
            </View>
          </View>
        </View>
      );
    }

    if (mode === 'text') {
      return (
        <>
          {error ? (
            <View
              style={{
                backgroundColor: c.dangerSoft,
                borderRadius: 14,
                padding: space.md,
                marginBottom: space.lg,
              }}
            >
              <Text style={{ color: c.ink, fontSize: type.tiny, lineHeight: 20 }}>{error}</Text>
            </View>
          ) : null}
          <Field label="اكتبها زي ما هتقولها">
            <Input
              value={text}
              onChangeText={setText}
              placeholder="مية وعشرين مواصلات"
              autoFocus
              onSubmitEditing={() => text.trim() && goConfirm(text.trim())}
            />
          </Field>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <Button title="جرّب المايك" small block onPress={() => void begin()} />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                title="فهمني"
                variant="primary"
                small
                block
                onPress={() => text.trim() && goConfirm(text.trim())}
              />
            </View>
          </View>
        </>
      );
    }

    if (!draft) return null;
    return (
      <>
        <View
          style={{
            backgroundColor: c.surface2,
            borderWidth: 1,
            borderColor: c.line,
            borderRadius: 14,
            padding: space.md,
            marginBottom: space.lg,
          }}
        >
          <Text style={{ color: c.muted, fontSize: type.tiny, marginBottom: 2 }}>فهمت من كلامك</Text>
          <Text style={{ color: c.ink, fontSize: type.bodySm, lineHeight: 24 }}>{`«${transcript}»`}</Text>
          {said ? (
            <Text style={{ color: c.accent, fontSize: type.tiny, marginTop: 6, fontWeight: '600' }}>{said}</Text>
          ) : null}
        </View>

        <Button
          title="صحّح بالصوت"
          icon="mic-outline"
          small
          block
          onPress={() => {
            setSaid(null);
            setMode('correct');
            void speech.start((text) => {
              setDraft((d) => {
                if (!d) return d;
                const edit = applyVoiceEdit(
                  { amount: d.amount, categoryId: d.categoryId, type: d.type, note: d.note, date: d.date },
                  text,
                  state.categories,
                  todayISO(),
                );
                setSaid(`«${text}» → ${edit.message}`);
                return { ...d, ...edit.patch, missingAmount: edit.patch.amount ? false : d.missingAmount };
              });
              setMode('confirm');
              haptic.tick();
            });
          }}
          style={{ marginBottom: space.lg }}
        />

        {draft.missingAmount ? (
          <View style={{ backgroundColor: c.dangerSoft, borderRadius: 14, padding: space.md, marginBottom: space.lg }}>
            <Text style={{ color: c.ink, fontSize: type.tiny, lineHeight: 20 }}>
              <Text style={{ fontWeight: '700' }}>مسمعتش المبلغ.</Text> اكتبه هنا أو دوس «قول تاني».
            </Text>
          </View>
        ) : null}

        <Segmented<TxType>
          value={draft.type}
          onChange={(v) => {
            const cat = state.categories.find((x) => x.id === draft.categoryId);
            const nextCat = !cat || cat.kind !== v || cat.archived ? firstCategoryId(state, v) : draft.categoryId;
            setDraft({ ...draft, type: v, categoryId: nextCat });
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
            value={draft.amount}
            onChangeText={(v) => {
              setDraft({ ...draft, amount: v });
              setError('');
            }}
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
                active={draft.categoryId === cat.id}
                onPress={() => setDraft({ ...draft, categoryId: cat.id })}
              />
            ))}
          </View>
        </Field>

        <Field label="ملاحظة (اختياري)">
          <Input value={draft.note} onChangeText={(v) => setDraft({ ...draft, note: v })} placeholder="زي ما تحب" />
        </Field>

        <Field label="التاريخ">
          <DateStepper
            label={dayLabel(draft.date)}
            onPrev={() => setDraft({ ...draft, date: shiftDate(draft.date, -1) })}
            onNext={() => setDraft({ ...draft, date: shiftDate(draft.date, 1) })}
          />
        </Field>

        {error ? <Text style={{ color: c.danger, fontSize: type.tiny, marginBottom: space.md }}>{error}</Text> : null}
      </>
    );
  };

  const footer = () => {
    if (mode === 'confirm') {
      return (
        <>
          <Button title="سجّل" variant="primary" block onPress={save} />
          <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm }}>
            <View style={{ flex: 1 }}>
              <Button title="قول تاني" small block onPress={() => void begin()} />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                title="تفاصيل أكتر"
                small
                block
                onPress={() => {
                  onClose();
                  onManual();
                }}
              />
            </View>
          </View>
        </>
      );
    }
    return (
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Button
            title="أكتب بدل الصوت"
            small
            block
            onPress={() => {
              speech.abort();
              setMode('text');
              setError('');
            }}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            title="إدخال كامل"
            small
            block
            onPress={() => {
              onClose();
              onManual();
            }}
          />
        </View>
      </View>
    );
  };

  return (
    <Sheet
      visible={visible}
      onClose={() => {
        speech.abort();
        onClose();
      }}
      title={mode === 'confirm' ? undefined : mode === 'text' ? 'اكتبها زي ما هتقولها' : undefined}
      subtitle={mode === 'text' ? 'مبلغ + تصنيف في سطر واحد، وهو يفهمها.' : undefined}
      footer={footer()}
    >
      {body()}
    </Sheet>
  );
}
