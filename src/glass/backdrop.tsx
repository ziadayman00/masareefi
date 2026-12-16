import React, { createContext, useContext } from 'react';
import type { View } from 'react-native';

/**
 * مرجع الشاشة اللي ورا الشيتات. الشيت بيصوّره عشان شيدر الزجاج يزح
 * بكسلات حقيقية من اللي وراه. الشيتات نفسها مش جوه المرجع ده.
 */
export const BackdropContext = createContext<React.RefObject<React.ComponentRef<typeof View> | null> | null>(null);

export function useBackdrop() {
  return useContext(BackdropContext) ?? undefined;
}
