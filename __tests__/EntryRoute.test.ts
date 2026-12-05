/**
 * 起動時（と「墓地へ戻る」）の振り分けのテスト
 * 利用規約に未同意 → 利用規約 / 墓が0基 → 画面1 / 1基以上 → 画面7
 */

import type { GraveInput } from '../Src/Domain/Grave';
import { formatLossShort } from '../Src/Domain/Format';
import { GraveService } from '../Src/Data/GraveService';
import { SettingsRepository } from '../Src/Data/SettingsRepository';
import { decideEntryRoute, needsTermsConsent } from '../Src/Navigation/EntryRoute';
import { TERMS_VERSION } from '../Src/Texts/Documents';
import { InMemoryGraveRepository } from '../TestSupport/InMemoryGraveRepository';
import { InMemoryStorage } from '../TestSupport/InMemoryStorage';

const input: GraveInput = {
  kind: 'stock',
  securityCode: '9999',
  productName: '架空ホールディングス',
  graveName: '架空ＨＤ',
  causeOfDeath: '決算またぎ',
  holdingMonths: 3,
  lossManYen: 80,
  will: null,
  cutDate: '2026-11-01',
};

function setup() {
  const settings = new SettingsRepository(new InMemoryStorage());
  const service = new GraveService(new InMemoryGraveRepository(), settings);
  return { settings, service };
}

describe('起動時の振り分け', () => {
  test('利用規約に同意していなければ、利用規約', async () => {
    const { settings, service } = setup();
    expect(needsTermsConsent(settings)).toBe(true);
    expect(await decideEntryRoute(service, settings)).toBe('TermsConsent');
  });

  test('古い版に同意しているだけなら、もう一度利用規約', async () => {
    const { settings, service } = setup();
    settings.setAgreedTermsVersion('0');
    expect(await decideEntryRoute(service, settings)).toBe('TermsConsent');
  });

  test('同意済みで墓が0基なら、画面1', async () => {
    const { settings, service } = setup();
    settings.setAgreedTermsVersion(TERMS_VERSION);
    expect(await decideEntryRoute(service, settings)).toBe('Start');
  });

  test('同意済みで墓が1基以上なら、画面7', async () => {
    const { settings, service } = setup();
    settings.setAgreedTermsVersion(TERMS_VERSION);
    await service.buildGrave(input, new Date(2026, 10, 29));
    expect(await decideEntryRoute(service, settings)).toBe('Home');
  });

  test('墓じまいで0基になれば、画面1', async () => {
    const { settings, service } = setup();
    settings.setAgreedTermsVersion(TERMS_VERSION);
    const r = await service.buildGrave(input, new Date(2026, 10, 29));
    if (!r.ok) {
      throw new Error('建てられなかった');
    }
    await service.closeGrave(r.grave.id);
    expect(await decideEntryRoute(service, settings, false)).toBe('Start');
  });

  test('「墓地へ戻る」では利用規約を確かめない', async () => {
    const { settings, service } = setup();
    expect(await decideEntryRoute(service, settings, false)).toBe('Start');
  });
});

describe('一覧用の短い損額', () => {
  test.each([
    [80, '−80万'],
    [3200, '−3,200万'],
    [18000, '−1億8,000万'],
    [10000, '−1億'],
  ])('%i → %s', (loss, expected) => {
    expect(formatLossShort(loss)).toBe(expected);
  });
});
