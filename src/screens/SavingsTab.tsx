import React, { useState } from 'react';
import { Platform, View } from 'react-native';
import { Segmented } from '../ui';
import { GoalsScreen } from './GoalsScreen';
import { Gam3eyatScreen } from './Gam3eyatScreen';
import { JameyaForm } from '../sheets/forms';

/** التحويش: أهداف | جمعيات — نفس التاب، سطحين. */
export function SavingsTab({
  onAdd, onEdit, onDeposit,
}: { onAdd: () => void; onEdit: (id: string) => void; onDeposit: (id: string) => void }) {
  const harness = Platform.OS === 'web' && typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search)
    : null;
  const [tab, setTab] = useState<'goals' | 'jameya'>(
    harness && harness.get('tab') === 'jameya' ? 'jameya' : 'goals',
  );
  const [jameyaOpen, setJameyaOpen] = useState(harness ? harness.get('sheet') === 'jameya' : false);
  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingTop: 10, paddingHorizontal: 22 }}>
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
        <Gam3eyatScreen onAdd={() => setJameyaOpen(true)} />
      )}
      <JameyaForm visible={jameyaOpen} onClose={() => setJameyaOpen(false)} />
    </View>
  );
}
