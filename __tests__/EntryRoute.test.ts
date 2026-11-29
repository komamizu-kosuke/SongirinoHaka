/**
 * 起動時（と「墓地へ戻る」）の振り分けのテスト
 * 利用規約に未同意 → 利用規約 / 墓が0基 → 画面1 / 1基以上 → 画面7
 */

import type { GraveInput } from '../Src/Domain/Grave';
import { formatLossShort } from '../Src/Domain/Format';
import { GraveService } from '../Src/Data/GraveService';
import { SettingsRepository } from '../Src/Data/SettingsRepository';
import { decideEntryRoute, needsTermsConsent } from '../Src/Navigation/EntryRoute';
import { TERMS_SECTIONS, TERMS_VERSION, ABOUT_SECTIONS } from '../Src/Texts/Terms';
import { InMemoryGraveRepository } from '../TestSupport/InMemoryGraveRepository';
import { InMemoryStorage } from '../TestSupport/InMemoryStorage';

const input: GraveInput = {
  securityCode: '9999',
  productName: '架空ホールディングス',
  graveName: '架空ＨＤ之墓',
  causeOfDeath: '決算またぎ',
  holdingMonths: 3,
  lossManYen: 80,
  will: null,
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

describe('利用規約とこのアプリについての文案', () => {
  const terms = TERMS_SECTIONS.map(s => s.heading + s.body).join('\n');
  const about = ABOUT_SECTIONS.map(s => s.heading + s.body).join('\n');

  test.each([
    ['投資助言ではない', /投資の助言・推奨/],
    ['墓じまい後の文言は皮肉の演出', /皮肉の演出/],
    ['データは端末内だけ・収集しない', /端末の中だけ[\s\S]*収集/],
    ['アプリを削除すると墓も消える', /削除すると[\s\S]*消え/],
  ])('利用規約に「%s」が入っている', (_, pattern) => {
    expect(terms).toMatch(pattern);
  });

  test('このアプリについてにも、投資助言ではないこと・皮肉の演出・端末内だけ・削除で消えることが入っている', () => {
    expect(about).toMatch(/投資の助言・推奨ではありません/);
    expect(about).toMatch(/皮肉の演出/);
    expect(about).toMatch(/端末の中だけ/);
    expect(about).toMatch(/削除すると、墓も消えます/);
  });
});
