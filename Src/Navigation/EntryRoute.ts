/**
 * 起動したとき（と、墓じまいのあとに「墓地へ戻る」とき）に表示する画面を決める
 * - 利用規約にまだ同意していない（または規約の版が上がった）→ 利用規約（同意）
 * - 墓が0基 → 画面1 初期画面
 * - 墓が1基以上 → 画面7 再訪時の初期画面
 */

import type { GraveService } from '../Data/GraveService';
import type { SettingsRepository } from '../Data/SettingsRepository';
import { TERMS_VERSION } from '../Texts/Documents';

export type EntryRoute = 'TermsConsent' | 'Start' | 'Home';

export function needsTermsConsent(settings: SettingsRepository): boolean {
  return settings.getAgreedTermsVersion() !== TERMS_VERSION;
}

export async function decideEntryRoute(
  service: GraveService,
  settings: SettingsRepository,
  checkTerms = true,
): Promise<EntryRoute> {
  if (checkTerms && needsTermsConsent(settings)) {
    return 'TermsConsent';
  }
  const graves = await service.listGraves();
  return graves.length === 0 ? 'Start' : 'Home';
}
