import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { I18nManager, Linking, Platform, View } from 'react-native';
import * as Notifications from 'expo-notifications';

/* التطبيق عربي بالكامل: الاتجاه ثابت من اليمين لليسار مهما كانت لغة الجهاز */
I18nManager.allowRTL(true);
I18nManager.forceRTL(true);
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from './src/theme';
import { StoreProvider, useStore } from './src/store';
import { Header, TabBar } from './src/components/Chrome';
import { ConfirmSheet } from './src/components/Sheet';
import { HomeScreen } from './src/screens/HomeScreen';
import { TransactionsScreen } from './src/screens/TransactionsScreen';
import { BudgetScreen } from './src/screens/BudgetScreen';
import { SavingsTab } from './src/screens/SavingsTab';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { VoiceSheet } from './src/voice/VoiceSheet';
import { CategoryForm, DepositForm, GoalForm, TransactionForm } from './src/sheets/forms';
import { exportBackup, importBackup } from './src/backup';
import { startFrameMonitor } from './src/perf/frames';
import { BackdropContext } from './src/glass/backdrop';
import { Backdrop, SettingsRoute } from './src/ui';
import { shiftMonth, thisPeriod } from './src/domain/period';
import { monthLabel } from './src/domain/format';
import type { TabId } from './src/domain/types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

type Screen = TabId | 'settings';

export default function App() {
  /* بنبدأ قياس الفريمات بدري عشان الزجاج يقرر لوحده لو نزل للسطح الثابت */
  useEffect(() => {
    startFrameMonitor();
  }, []);

  return (
    <SafeAreaProvider>
      <StoreProvider>
        <Themed />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

/** بيقرا المظهر من الحالة، وبعدين يبني الواجهة جوه الثيم */
function Themed() {
  const { state } = useStore();
  return (
    <ThemeProvider pref={state.theme}>
      <Shell />
    </ThemeProvider>
  );
}

function Shell() {
  const { c, dark, space } = useTheme();
  const store = useStore();
  const contentRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const { state, status, clearStatus, play, showStatus } = store;

  const [screen, setScreen] = useState<Screen>(() => {
    /* للفحص البصري على الويب فقط: ?screen=tx يفتح الشاشة على طول */
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search).get('screen');
      if (q && ['home', 'tx', 'budget', 'goals', 'settings'].indexOf(q) >= 0) return q as Screen;
    }
    return 'home';
  });
  const [period, setPeriod] = useState(() => thisPeriod(state.settings.monthStart));

  const [voiceOpen, setVoiceOpen] = useState(false);
  const [txForm, setTxForm] = useState<{ open: boolean; id?: string | null; recurringId?: string | null }>({ open: false });
  const [goalForm, setGoalForm] = useState<{ open: boolean; id?: string | null }>({ open: false });
  const [deposit, setDeposit] = useState<{ open: boolean; id: string | null }>({ open: false, id: null });
  const [catForm, setCatForm] = useState<{ open: boolean; id?: string | null; kind: 'expense' | 'income' }>({
    open: false,
    id: null,
    kind: 'expense',
  });
  const [wipeOpen, setWipeOpen] = useState(false);
  const pendingRecurringId = useRef<string | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const route = (response: Notifications.NotificationResponse | null) => {
      if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
      const recurringId = response.notification.request.content.data?.recurringId;
      if (typeof recurringId !== 'string') return;
      setScreen('home');
      if (store.ready) setTxForm({ open: true, recurringId });
      else pendingRecurringId.current = recurringId;
      void Notifications.clearLastNotificationResponseAsync();
    };
    const initial = Notifications.getLastNotificationResponse();
    route(initial);
    const subscription = Notifications.addNotificationResponseReceivedListener(route);
    return () => subscription.remove();
  }, [store.ready]);

  useEffect(() => {
    if (!store.ready || !pendingRecurringId.current) return;
    setTxForm({ open: true, recurringId: pendingRecurringId.current });
    pendingRecurringId.current = null;
  }, [store.ready]);

  /* من بره التطبيق: تايل أو ودجت أو اختصار -> شاشة الاستماع على طول */
  useEffect(() => {
    const open = (url: string | null | undefined) => {
      if (url && url.indexOf('voice') >= 0) setVoiceOpen(true);
    };
    Linking.getInitialURL().then(open).catch(() => undefined);
    const sub = Linking.addEventListener('url', (e) => open(e.url));
    return () => sub.remove();
  }, []);

  /* للفحص البصري على الويب فقط: ?jameya=1 يزرع جمعيتين زي الموك */
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const q = new URLSearchParams(window.location.search);
    if (q.get('jameya') !== '1') return;
    if (!store.ready || (state.jameyas ?? []).length) return;
    const now = new Date();
    const start = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    store.addJameya({
      name: 'جمعية الشغل',
      members: ['أنا', 'محمود', 'سارة', 'حسن', 'نور', 'كريم'],
      installment: 100000,
      startMonth: start,
      myIndex: 0,
    });
    store.addJameya({
      name: 'جمعية العيلة',
      members: ['أنا', 'بابا', 'ماما', 'أحمد', 'منى', 'خالد', 'هدى', 'يوسف'],
      installment: 50000,
      startMonth: start,
      myIndex: 6,
    });
  }, [store.ready, (state.jameyas ?? []).length]); // eslint-disable-line react-hooks/exhaustive-deps

  /* للفحص البصري على الويب فقط: ?sheet=tx|voice|goal|cat|confirm يفتح الورقة على طول */
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const q = new URLSearchParams(window.location.search).get('sheet');
    if (!q) return;
    if (q === 'tx') setTxForm({ open: true });
    else if (q === 'voice') setVoiceOpen(true);
    else if (q === 'goal') setGoalForm({ open: true });
    else if (q === 'cat') setCatForm({ open: true, kind: 'expense' });
    else if (q === 'confirm') setWipeOpen(true);
  }, []);

  /* للفحص البصري على الويب فقط: ?demo=1 يزرع عمليات واقعية عشان الشاشات تتشاف مليانة */
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    if (new URLSearchParams(window.location.search).get('demo') !== '1') return;
    if (!store.ready || state.transactions.length) return;
    const today = new Date();
    const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-0${Math.min(9, today.getDate())}`;
    const seed: [string, string, number, string][] = [
      ['c-mowaslat', 'مشوار الشغل', 241000, iso],
      ['c-akl', 'قهوة', 9600, iso],
      ['c-akl', 'غدا بره', 186000, iso],
      ['c-beit', 'مشتريات البيت', 124000, iso],
      ['c-mobile', 'النت', 62000, iso],
    ];
    seed.forEach(([categoryId, note, amount, date]) =>
      store.addTransaction({ type: 'expense', amount, categoryId, note, date, goalId: null }),
    );
    store.addTransaction({
      type: 'income', amount: 920000, categoryId: 'c-salary', note: 'الراتب', date: iso, goalId: null,
    });
  }, [store.ready, state.transactions.length]); // eslint-disable-line react-hooks/exhaustive-deps

  /* للفحص البصري على الويب فقط: ?goal=1 يزرع هدفين بتحويش حقيقي عليهم */
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    if (new URLSearchParams(window.location.search).get('goal') !== '1') return;
    if (!store.ready || state.goals.length) return;
    store.addGoal('لابتوب', 3000000);
    store.addGoal('احتياطي', 1000000);
  }, [store.ready, state.goals.length]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    if (new URLSearchParams(window.location.search).get('goal') !== '1') return;
    if (!store.ready || state.goals.length !== 2) return;
    if (state.transactions.some((t) => t.goalId)) return;
    const today = new Date();
    const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-0${Math.min(9, today.getDate())}`;
    store.addTransaction({
      type: 'expense', amount: 850000, categoryId: 'c-tahweesh', note: 'لابتوب', date: iso, goalId: state.goals[0].id,
    });
    store.addTransaction({
      type: 'expense', amount: 250000, categoryId: 'c-tahweesh', note: 'احتياطي', date: iso, goalId: state.goals[1].id,
    });
  }, [store.ready, state.goals.length, state.transactions.length]); // eslint-disable-line react-hooks/exhaustive-deps

  /* للفحص البصري على الويب فقط: ?caps=1 يحط سقوف للميزانية، واحد منهم متعدّي */
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    if (new URLSearchParams(window.location.search).get('caps') !== '1') return;
    if (!store.ready || !state.transactions.length) return;
    if (Object.keys(state.budgets[period] ?? {}).length) return;
    store.setBudget(period, 'c-mowaslat', 300000);
    store.setBudget(period, 'c-akl', 250000);
    store.setBudget(period, 'c-beit', 150000);
    store.setBudget(period, 'c-mobile', 50000);
  }, [store.ready, state.transactions.length, state.budgets, period]); // eslint-disable-line react-hooks/exhaustive-deps

  /* لو بداية الشهر اتغيرت، الشهر المعروض يتظبط */
  useEffect(() => {
    setPeriod(thisPeriod(state.settings.monthStart));
  }, [state.settings.monthStart]);

  const goTo = useCallback((next: Screen) => {
    clearStatus();
    if (next !== screen) play('nav');
    setScreen(next);
  }, [clearStatus, play, screen]);

  const onExport = async () => {
    const res = await exportBackup(state);
    if (res.ok) {
      if (res.exportedAt) store.markExported(res.exportedAt);
      showStatus(`صدّرنا ${res.fileName ?? 'الملف'}`);
      play('save');
    } else if (res.message) {
      showStatus(res.message);
      play('error');
    }
  };

  const onImport = async () => {
    const res = await importBackup();
    if (res.canceled) return;
    if (!res.ok || !res.state) {
      showStatus(res.message ?? 'الاستيراد وقف');
      play('error');
      return;
    }
    store.replaceState(res.state);
    showStatus(`اتستورد: ${res.state.transactions.length} عملية`);
    play('save');
    setScreen('home');
    setPeriod(thisPeriod(res.state.settings.monthStart));
  };

  const headerSub = () => {
    if (screen === 'settings') return 'الصوت، العملة، والنسخة الاحتياطية';
    if (screen === 'home') {
      const n = state.transactions.length;
      return n ? `${n} ${n === 1 ? 'عملية محفوظة' : 'عمليات محفوظة'} على جهازك` : 'بياناتك على جهازك';
    }
    return monthLabel(period);
  };

  const screenView = () => {
    switch (screen) {
      case 'home':
        return (
          <HomeScreen
            period={period}
            onPrev={() => setPeriod((p) => shiftMonth(p, -1))}
            onNext={() => setPeriod((p) => shiftMonth(p, 1))}
            onSelectPeriod={setPeriod}
            goTo={goTo}
            onVoice={() => setVoiceOpen(true)}
            onAddManual={() => setTxForm({ open: true })}
          />
        );
      case 'tx':
        return (
          <TransactionsScreen
            period={period}
            onPrev={() => setPeriod((p) => shiftMonth(p, -1))}
            onNext={() => setPeriod((p) => shiftMonth(p, 1))}
            onSelectPeriod={setPeriod}
            onEdit={(id) => setTxForm({ open: true, id })}
            onAdd={() => setTxForm({ open: true })}
          />
        );
      case 'budget':
        return (
          <BudgetScreen
            period={period}
            onPrev={() => setPeriod((p) => shiftMonth(p, -1))}
            onNext={() => setPeriod((p) => shiftMonth(p, 1))}
            onSelectPeriod={setPeriod}
          />
        );
      case 'goals':
        return (
          <SavingsTab
            onAdd={() => setGoalForm({ open: true })}
            onEdit={(id) => setGoalForm({ open: true, id })}
            onDeposit={(id) => setDeposit({ open: true, id })}
          />
        );
      case 'settings':
      default:
        return (
          <SettingsScreen
            onExport={onExport}
            onImport={onImport}
            onWipe={() => setWipeOpen(true)}
            onAddCategory={(kind) => setCatForm({ open: true, kind })}
            onEditCategory={(id) => setCatForm({ open: true, id, kind: 'expense' })}
          />
        );
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <SettingsRoute.Provider value={() => goTo('settings')}>
      <Backdrop />
      <StatusBar style={dark ? 'light' : 'dark'} />
      <BackdropContext.Provider value={contentRef}>
      <SafeAreaView ref={contentRef} edges={['top']} collapsable={false} style={{ flex: 1 }}>
        {null /* الهيدر القديم اتشال: كل شاشة عندها عنوانها */}
        <View style={{ flex: 1 }}>{screenView()}</View>
        <TabBar
          tab={screen}
          onChange={(t) => goTo(t)}
          onMic={() => setVoiceOpen(true)}
          showMic={screen !== 'settings' && !(screen === 'home' && state.transactions.length === 0)}
          micActive={voiceOpen}
        />
      </SafeAreaView>
      </BackdropContext.Provider>
      </SettingsRoute.Provider>

      <VoiceSheet
        visible={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onManual={() => setTxForm({ open: true })}
      />
      <TransactionForm
        visible={txForm.open}
        txId={txForm.id}
        recurringId={txForm.recurringId}
        onClose={() => setTxForm({ open: false })}
      />
      <GoalForm visible={goalForm.open} goalId={goalForm.id} onClose={() => setGoalForm({ open: false })} />
      <DepositForm visible={deposit.open} goalId={deposit.id} onClose={() => setDeposit({ open: false, id: null })} />
      <CategoryForm
        visible={catForm.open}
        categoryId={catForm.id}
        kind={catForm.kind}
        onClose={() => setCatForm({ open: false, id: null, kind: 'expense' })}
      />
      <ConfirmSheet
        visible={wipeOpen}
        title="تمسح كل البيانات؟"
        body={`هتتمسح ${state.transactions.length} عملية وكل الميزانيات والأهداف. مفيش رجعة بعد كده إلا لو عندك ملف نسخة.`}
        okLabel="امسح كل حاجة"
        danger
        onCancel={() => setWipeOpen(false)}
        onConfirm={() => {
          store.wipe();
          setWipeOpen(false);
          setScreen('home');
          showStatus('اتمسح كله');
        }}
      />
    </View>
  );
}
