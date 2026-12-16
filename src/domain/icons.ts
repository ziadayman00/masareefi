import type { Ionicons } from '@expo/vector-icons';

/** أيقونة كل تصنيف. الأيقونة جزء من هوية البند، مش زينة. */
const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  'c-mowaslat': 'bus-outline',
  'c-akl': 'restaurant-outline',
  'c-beit': 'home-outline',
  'c-mobile': 'phone-portrait-outline',
  'c-shakhsi': 'person-outline',
  'c-tahweesh': 'wallet-outline',
  'c-okhra': 'ellipsis-horizontal-circle-outline',
  'c-salary': 'cash-outline',
  'c-freelance': 'laptop-outline',
  'c-inc-okhra': 'add-circle-outline',
};

export function categoryIcon(id: string): keyof typeof Ionicons.glyphMap {
  return ICONS[id] ?? 'pricetag-outline';
}
