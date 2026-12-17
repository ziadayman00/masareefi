import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { todayISO } from './domain/format';
import { buildBackup, parseBackup } from './domain/storage';
import type { AppState } from './domain/types';

/**
 * النسخة الاحتياطية: تصدير ملف JSON ومشاركته (Drive، واتساب، أي حاجة)،
 * واستيراده تاني. نفس شكل الملف اللي التطبيق بيصدّره من الأول،
 * فنسخة الويب القديمة بتتقرا هنا عادي.
 */

export interface ExportResult {
  ok: boolean;
  fileName?: string;
  exportedAt?: string;
  message?: string;
}

export async function exportBackup(state: AppState): Promise<ExportResult> {
  const fileName = `masareefi-${todayISO()}.json`;
  try {
    const exportedAt = new Date().toISOString();
    const backup = buildBackup(state, exportedAt);
    const file = new File(Paths.cache, fileName);
    if (file.exists) file.delete();
    file.create();
    await file.write(JSON.stringify(backup, null, 2));

    if (!(await Sharing.isAvailableAsync())) {
      return { ok: false, message: 'المشاركة مش متاحة على الجهاز ده، فمقدرناش نصدّر الملف.' };
    }
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'صدّر نسخة من مصاريفي',
      UTI: 'public.json',
    });
    return { ok: true, fileName, exportedAt };
  } catch {
    return { ok: false, message: 'التصدير وقف. جرّب تاني.' };
  }
}

export interface ImportResult {
  ok: boolean;
  canceled?: boolean;
  state?: AppState;
  message?: string;
}

export async function importBackup(): Promise<ImportResult> {
  try {
    const picked = await DocumentPicker.getDocumentAsync({
      type: ['application/json', 'text/plain', 'application/octet-stream'],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (picked.canceled) return { ok: false, canceled: true };

    const asset = picked.assets?.[0];
    if (!asset) return { ok: false, message: 'مفيش ملف.' };

    const text = await new File(asset.uri).text();
    const state = parseBackup(text);
    if (!state) return { ok: false, message: 'الملف شكله مش نسخة من التطبيق.' };
    return { ok: true, state };
  } catch {
    return { ok: false, message: 'مقدرناش نقرا الملف.' };
  }
}
