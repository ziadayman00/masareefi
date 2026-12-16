import React, { useState } from 'react';
import { View } from 'react-native';
import { useTheme } from '../theme';
import { Segmented } from '../ui';
import { GoalsScreen } from './GoalsScreen';
import { Gam3eyatScreen } from './Gam3eyatScreen';
import { useStore } from '../store';

/** التحويش: أهداف | جمعيات — نفس التاب، سطحين. */
export function SavingsTab({
  onAdd, onEdit, onDeposit,
}: { onAdd: () => void; onEdit: (id: string) => void; onDeposit: (id: string) => void }) {
  const [tab, setTab] = useState<'goals' | 'jameya'>('goals');
  const { showStatus } = useStore();
  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingTop: 8, paddingHorizontal: 0 }}>
        <Segmented
          options={[
            { value: 'goals' as const, label: 'أهداف' },
            { value: 'jameya' as const, label: 'جمعيات' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>
      {tab === 'goals' ? (
        <GoalsScreen onAdd={onAdd} onEdit={onEdit} onDeposit={onDeposit} />
      ) : (
        <Gam3eyatScreen onAdd={() => showStatus('إنشاء جمعية جديدة لسه مش مبني')} />
      )}
    </View>
  );
}
