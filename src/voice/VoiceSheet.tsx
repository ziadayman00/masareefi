import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Sheet } from '../components/Sheet';
import { DateStepper } from '../components/Chrome';
import { Button, Chip, Field, Input, Segmented } from '../ui';
import { Backdrop } from '../ui';
import { useTheme } from '../theme';
import { useStore } from '../store';
import { haptic } from '../haptics';
import { useSpeech } from './useSpeech';
import { useOnline } from './useOnline';
import { applyVoiceEdit, parseSpoken } from '../domain/parse';
import { Wave } from './Wave';
import { curSym, dayLabel, fmt, fmtInput, isoOf, parseISO, toMinor, todayISO } from '../domain/format';
import { activeCategories, firstCategoryId } from '../domain/selectors';
import type { TxType } from '../domain/types';

type Mode = 'ready' | 'listening' | 'text' | 'confirm' | 'correct';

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
 * شاشة الصوت: توضح الخصوصية أولاً، ثم تبدأ التسجيل بطلب المستخدم، وتعرض التأكيد قبل الحفظ.
 * لو المايك مش متاح أو الإذن مرفوض، نفس الشاشة بتبقى كتابة بنفس السرعة.
 */
export function VoiceSheet({
  visible, onClose, onManual,
}: { visible: boolean; onClose: () => void; onManual: () => void }) {
  const { c, dark, space, type } = useTheme();
  const { state, addTransaction, play, showStatus } = useStore();
  const speech = useSpeech();

  const [mode, setMode] = useState<Mode>('ready');
  const [transcript, setTranscript] = useState('');
  const [text, setText] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState('');
  const [said, setSaid] = useState<string | null>(null);
  const started = useRef(false);
  const forceListen = Platform.OS === 'web' && typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).get('forceListen') === '1';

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
    setMode(forceListen ? 'listening' : 'ready');
    setTranscript('');
    setText('');
    setDraft(null);
    setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  /* سطر واحد بس، ولما يكون التعرف محتاج نت فعلاً ومفيش نت */
  const online = useOnline(speech.engine === 'online');
  const offlineNote = speech.engine === 'online' && !online && mode === 'listening';

  // أي خطأ من التعرف بينقلنا للكتابة على طول
  useEffect(() => {
    if (forceListen) return;
    if (speech.error && mode === 'listening') {
      setMode('text');
      setError(speech.error);
      play('error');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speech.error]);

  /* للفحص البصري على الويب فقط: ?vstate=correct|confirm يفتح الحالة على طول */
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !visible) return;
    const q = new URLSearchParams(window.location.search).get('vstate');
    if (!q) return;
    setTranscript('قهوة بستة وتسعين');
    setDraft({
      type: 'expense', amount: '96', categoryId: 'c-akl', note: 'قهوة', date: todayISO(), missingAmount: false,
    });
    setMode(q === 'correct' ? 'correct' : 'confirm');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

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
    if (mode === 'ready') {
      return (
        <View style={{ alignItems: 'center', paddingVertical: space.xl }}>
          <View
            style={{
              width: 76, height: 76, borderRadius: 999, alignItems: 'center', justifyContent: 'center',
              backgroundColor: c.ink, marginBottom: space.lg,
            }}
          >
            <Ionicons name="mic" size={30} color={c.onAccent} />
          </View>
          <Text style={{ color: c.ink, fontSize: 23, fontWeight: '800', textAlign: 'center' }}>
            سجّلها بصوتك
          </Text>
          <Text style={{ color: c.muted, fontSize: 14, lineHeight: 23, textAlign: 'center', marginTop: space.md }}>
            {'مصاريفي ما بيرفعش تسجيلك لخادم خاص بيه. حسب جهازك وإعدادات خدمة التعرف، ممكن الصوت يتعالج على الجهاز أو عبر الإنترنت. تقدر تختار الكتابة بدل الصوت.'}
          </Text>
          <Text style={{ color: c.ink2, fontSize: 13, lineHeight: 21, textAlign: 'center', marginTop: space.md }}>
            {'راجع المبلغ والتصنيف والتاريخ قبل ما تسجّل العملية.'}
          </Text>
        </View>
      );
    }

    if (mode === 'listening' || mode === 'correct') {
      const isFix = mode === 'correct';
      return (
        <View style={{ paddingVertical: space.md }}>
          {/* دايرة المايك بحلقات — زي الموك */}
          <View style={{ alignItems: 'center', marginTop: 40 }}>
            {/* توهج واحد بيتلاشى من غير أي حرف */}
            {[
              { d: 128, col: '#FFFFFF', a: 0.10 },
              { d: 116, col: '#FFFFFF', a: 0.12 },
              { d: 104, col: '#FFFFFF', a: 0.14 },
              { d: 158, col: '#0B1A14', a: 0.012 },
              { d: 182, col: '#0B1A14', a: 0.010 },
              { d: 206, col: '#0B1A14', a: 0.008 },
            ].map(({ d, col, a }) => (
              <View
                key={`${col}-${d}`}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 58 - d / 2,
                  width: d,
                  height: d,
                  borderRadius: 999,
                  backgroundColor: col,
                  opacity: speech.state === 'listening' ? a : a * 0.6,
                }}
              />
            ))}
            <View
              style={{
                width: 96, height: 96, borderRadius: 999, alignItems: 'center', justifyContent: 'center',
                backgroundColor: c.ink,
                shadowColor: '#0B1A14', shadowOpacity: dark ? 0.5 : 0.22, shadowRadius: 22,
                shadowOffset: { width: 0, height: 12 }, elevation: 6,
              }}
            >
              <Ionicons name="mic" size={34} color={c.onAccent} />
            </View>
          </View>

          <View style={{ marginTop: 34 }}>
            <Wave level={speech.level} active={speech.state === 'listening'} height={64} />
          </View>

          <Text style={{ color: c.ink, fontSize: 26, fontWeight: '800', textAlign: 'center', marginTop: 26 }}>
            {isFix ? 'قول التصحيح' : 'بسمعك…'}
          </Text>
          <Text style={{ color: c.muted, fontSize: 12.5, textAlign: 'center', marginTop: 6 }}>
            {isFix ? 'قول الصح وأنا أظبطه' : 'اتكلم عادي، هسجّل أول ما تسكت'}
          </Text>

          {/* في التصحيح لازم تشوف بتصحّح إيه، مش تفتكر */}
          {isFix && draft ? (
            <Text style={{ color: c.ink2, fontSize: 13, textAlign: 'center', marginTop: 12 }}>
              {(() => {
                const cat = state.categories.find((x) => x.id === draft.categoryId)?.name ?? '';
                const amt = draft.amount ? `${draft.amount} ${curSym(state.settings.currency)}` : 'من غير مبلغ';
                return `بتصحّح: ${draft.note || cat || 'المصروف'} · ${amt}`;
              })()}
            </Text>
          ) : null}

          <Text
            numberOfLines={3}
            style={{
              color: speech.interim ? c.ink : c.muted,
              fontSize: 20, fontWeight: '700', textAlign: 'center', minHeight: 56,
              marginTop: 22, lineHeight: 28,
            }}
          >
            {speech.interim || (speech.state === 'listening' ? '…' : 'مستني الصوت')}
          </Text>

          {offlineNote ? (
            <Text style={{ color: c.muted, fontSize: 12.5, textAlign: 'center', marginTop: 10 }}>
              مفيش نت. التعرف على الكلام محتاج نت على الجهاز ده، فتقدر تكتب المصروف بدل الصوت.
            </Text>
          ) : null}

          {(() => {
            const live = speech.interim.trim();
            if (!live) return null;
            const parsed = parseSpoken(live, state.categories, todayISO());
            const catName = parsed.categoryId
              ? (state.categories.find((x) => x.id === parsed.categoryId)?.name ?? '')
              : '';
            const amt = parsed.amount ? fmt(Math.round(parsed.amount * 100)) : '';
            if (!catName && !amt) return null;
            return (
              <View
                style={{
                  alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8,
                  paddingHorizontal: 18, height: 44, borderRadius: 999, marginTop: 18,
                  backgroundColor: dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.85)',
                  borderWidth: 1, borderColor: dark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.9)',
                }}
              >
                {catName ? <Text style={{ color: c.ink, fontSize: 13.5, fontWeight: '600' }}>{catName}</Text> : null}
                {catName && amt ? <Text style={{ color: c.muted, fontSize: 13 }}>·</Text> : null}
                {amt ? (
                  <Text style={{ color: c.ink, fontSize: 13.5, fontWeight: '700', writingDirection: 'ltr' }}>
                    {`${amt} ${curSym(state.settings.currency)}`}
                  </Text>
                ) : null}
                <Text style={{ color: c.muted, fontSize: 13 }}>·</Text>
                <Text style={{ color: c.muted, fontSize: 13 }}>هيتسجّل</Text>
              </View>
            );
          })()}

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 16 }}>
            <View style={{ width: 5, height: 5, borderRadius: 999, backgroundColor: c.ink, opacity: 0.5 }} />
            <Text style={{ color: c.muted, fontSize: 11 }}>
              {`محرك التعرف: ${speech.engine === 'on-device' ? 'على الجهاز' : speech.engine === 'online' ? 'خدمة النظام؛ قد تستخدم الإنترنت' : '—'}`}
              {speech.restarts > 0 ? ` · أعاد ${speech.restarts}` : ''}
            </Text>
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
              placeholder="المبلغ"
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
    if (mode === 'ready') {
      return (
        <>
          <Button title="ابدأ التسجيل" variant="primary" block onPress={() => void begin()} />
          <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm }}>
            <View style={{ flex: 1 }}>
              <Button
                title="اكتب بدل الصوت"
                small
                block
                onPress={() => setMode('text')}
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
        </>
      );
    }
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

  const close = () => {
    speech.abort();
    onClose();
  };

  /* شاشة الاستماع كاملة زي الموك: مش شيت */
  if (mode === 'ready' || mode === 'listening' || mode === 'correct') {
    return (
      <Modal visible={visible} animationType="fade" onRequestClose={close} statusBarTranslucent>
        <View style={{ flex: 1, paddingHorizontal: space.xl }}>
          <Backdrop />
          <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 52, marginTop: 4 }}>
              <Text style={{ color: c.ink, fontSize: 15, fontWeight: '700' }}>
                سجّل مصروف
              </Text>
              <View style={{ position: 'absolute', end: 0 }}>
                <Pressable
                  onPress={close}
                  accessibilityLabel="إغلاق"
                  style={{
                    width: 34, height: 34, borderRadius: 999, alignItems: 'center', justifyContent: 'center',
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: dark ? 'rgba(255,255,255,0.18)' : 'rgba(11,13,12,0.14)',
                    shadowColor: '#0B1A14', shadowOpacity: dark ? 0 : 0.08, shadowRadius: 10,
                    shadowOffset: { width: 0, height: 4 }, elevation: dark ? 0 : 2,
                  }}
                >
                  <Ionicons name="close" size={15} color={c.ink2} />
                </Pressable>
              </View>
            </View>
            <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} showsVerticalScrollIndicator={false}>
              {body()}
            </ScrollView>
            <View style={{ paddingTop: space.md }}>
              <Button
                title={mode === 'correct' ? 'خلاص' : 'اقفل وسجّل'}
                variant="primary"
                block
                onPress={() => speech.stop()}
              />
              <Pressable
                onPress={() => {
                  speech.abort();
                  if (mode === 'correct') setMode('confirm');
                  else setMode('text');
                }}
                accessibilityRole="button"
                style={{ paddingVertical: 16 }}
              >
                <Text style={{ color: c.muted, fontSize: 13.5, textAlign: 'center' }}>إلغاء</Text>
              </Pressable>
            </View>
          </SafeAreaView>
        </View>
      </Modal>
    );
  }

  return (
    <Sheet
      visible={visible}
      onClose={close}
      title={mode === 'confirm' ? undefined : mode === 'text' ? 'اكتبها زي ما هتقولها' : undefined}
      subtitle={mode === 'text' ? 'مبلغ + تصنيف في سطر واحد، وهو يفهمها.' : undefined}
      footer={footer()}
    >
      {body()}
    </Sheet>
  );
}
