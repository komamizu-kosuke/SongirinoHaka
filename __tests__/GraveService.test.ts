/**
 * 墓を建てる・お参り・墓じまいのテスト（メモリ上の代わりの部品で動かす）
 */

import type { GraveInput } from '../Src/Domain/Grave';
import { GraveService } from '../Src/Data/GraveService';
import { SettingsRepository } from '../Src/Data/SettingsRepository';
import { InMemoryGraveRepository } from '../TestSupport/InMemoryGraveRepository';
import { InMemoryStorage } from '../TestSupport/InMemoryStorage';
import { fromJst } from '../Src/Domain/JapanTime';

const local = (y: number, m: number, d: number, h = 12) => fromJst(y, m, d, h);

const input = (over: Partial<GraveInput> = {}): GraveInput => ({
  kind: 'stock',
  securityCode: '9999',
  productName: '架空ホールディングス',
  graveName: '架空ＨＤ',
  causeOfDeath: '決算またぎ',
  holdingMonths: 3,
  lossManYen: 80,
  will: null,
  cutDate: '2026-01-15',
  ...over,
});

function setup() {
  const repo = new InMemoryGraveRepository();
  const settings = new SettingsRepository(new InMemoryStorage());
  return { repo, settings, service: new GraveService(repo, settings) };
}

describe('墓を建てる', () => {
  test('建てた墓が一覧に出る', async () => {
    const { service } = setup();
    const r = await service.buildGrave(input(), local(2026, 11, 29));
    expect(r.ok).toBe(true);
    expect((await service.listGraves()).length).toBe(1);
  });

  test('損切り日は今日（日本時間）まで。明日の日付では建てない', async () => {
    const { service } = setup();
    // 日本時間 2026/11/29 の朝（世界共通の時刻では前の日）
    const now = fromJst(2026, 11, 29, 8, 0);
    const ok = await service.buildGrave(input({ cutDate: '2026-11-29' }), now);
    expect(ok.ok && ok.grave.cutDate).toBe('2026-11-29');
    const ng = await service.buildGrave(input({ cutDate: '2026-11-30' }), now);
    expect(ng.ok).toBe(false);
    expect(!ng.ok && ng.reason === 'invalid' && ng.errors.cutDate).toBeTruthy();
  });

  test('100基まで建てられ、101基目は建てられない', async () => {
    const { service } = setup();
    for (let i = 0; i < 100; i++) {
      const r = await service.buildGrave(input({ lossManYen: i + 1 }), local(2026, 11, 29));
      expect(r.ok).toBe(true);
    }
    expect(await service.canBuildMore()).toBe(false);
    const r101 = await service.buildGrave(input(), local(2026, 11, 29));
    expect(r101).toEqual({ ok: false, reason: 'limit' });
    expect((await service.listGraves()).length).toBe(100);
  });

  test('墓じまいで99基になれば、また建てられる', async () => {
    const { service } = setup();
    for (let i = 0; i < 100; i++) {
      await service.buildGrave(input(), local(2026, 11, 29));
    }
    const first = (await service.listGraves())[0];
    await service.closeGrave(first.id);
    expect(await service.canBuildMore()).toBe(true);
    expect((await service.buildGrave(input(), local(2026, 11, 29))).ok).toBe(true);
  });

  test('保存の前にもう一度チェックし、おかしな入力は保存しない', async () => {
    const { service, repo } = setup();
    const r = await service.buildGrave(input({ lossManYen: 0, causeOfDeath: 'あ'.repeat(26) }), local(2026, 11, 29));
    expect(r.ok).toBe(false);
    if (!r.ok && r.reason === 'invalid') {
      expect(Object.keys(r.errors).sort()).toEqual(['causeOfDeath', 'lossManYen']);
    }
    expect(repo.graves.length).toBe(0);
  });

  test('保存する値はそろえてから（前後の空白、証券コードの全角・小文字）', async () => {
    const { service } = setup();
    const r = await service.buildGrave(input({ securityCode: '１３０ａ', productName: ' 架空 ' }), local(2026, 11, 29));
    expect(r.ok && r.grave.securityCode).toBe('130A');
    expect(r.ok && r.grave.productName).toBe('架空');
  });

  test('同じ銘柄の墓があるかを確かめられる（建てるのは許す）', async () => {
    const { service } = setup();
    await service.buildGrave(input(), local(2026, 11, 29));
    expect(await service.hasSameProduct({ securityCode: '９９９９', productName: '別名' })).toBe(true);
    expect(await service.hasSameProduct({ securityCode: null, productName: '架空ホールディングス' })).toBe(true);
    expect(await service.hasSameProduct({ securityCode: null, productName: '別の銘柄' })).toBe(false);
    expect((await service.buildGrave(input(), local(2026, 11, 29))).ok).toBe(true);
  });
});

describe('お参り', () => {
  test('お参り回数と前回のお参りは、その墓のログから求める', async () => {
    const { service } = setup();
    const a = await service.buildGrave(input(), local(2026, 11, 1));
    const b = await service.buildGrave(input({ productName: '幻想商事' }), local(2026, 11, 1));
    if (!a.ok || !b.ok) {
      throw new Error('建てられなかった');
    }
    expect(await service.getVisitSummary(a.grave.id)).toEqual({ count: 0, lastVisitAt: null });

    await service.recordVisit(a.grave.id, local(2026, 11, 2, 7));
    await service.recordVisit(a.grave.id, local(2026, 11, 3, 21));
    await service.recordVisit(b.grave.id, local(2026, 11, 4, 9));

    expect(await service.getVisitSummary(a.grave.id)).toEqual({
      count: 2,
      lastVisitAt: local(2026, 11, 3, 21).getTime(),
    });
    expect((await service.getVisitSummary(b.grave.id)).count).toBe(1);
  });

  test('どの墓でもよいので、お参りした日が続けば連続日数が増える', async () => {
    const { service } = setup();
    const a = await service.buildGrave(input(), local(2026, 12, 30));
    const b = await service.buildGrave(input(), local(2026, 12, 30));
    if (!a.ok || !b.ok) {
      throw new Error('建てられなかった');
    }
    await service.recordVisit(a.grave.id, local(2026, 12, 30));
    await service.recordVisit(b.grave.id, local(2026, 12, 31));
    await service.recordVisit(a.grave.id, local(2027, 1, 1));
    expect(service.getStreakDays(local(2027, 1, 1, 23))).toBe(3);
    // 翌日はまだお参りしていなくても続いている
    expect(service.getStreakDays(local(2027, 1, 2, 23))).toBe(3);
    // その次の日は途切れる
    expect(service.getStreakDays(local(2027, 1, 3, 0))).toBe(0);
  });

  test('無い墓へのお参りは記録せず、連続日数も変えない', async () => {
    const { service } = setup();
    expect(await service.recordVisit('none', local(2026, 11, 29))).toBeNull();
    expect(service.getStreakDays(local(2026, 11, 29))).toBe(0);
  });
});

describe('墓じまい', () => {
  test('その墓とお参りログだけを消し、ほかの墓のログは残す', async () => {
    const { service, repo } = setup();
    const a = await service.buildGrave(input(), local(2026, 11, 1));
    const b = await service.buildGrave(input(), local(2026, 11, 1));
    if (!a.ok || !b.ok) {
      throw new Error('建てられなかった');
    }
    await service.recordVisit(a.grave.id, local(2026, 11, 2));
    await service.recordVisit(b.grave.id, local(2026, 11, 2));

    expect(await service.closeGrave(a.grave.id)).toBe(true);
    expect(await service.getGrave(a.grave.id)).toBeNull();
    expect(repo.logs.every(l => l.graveId === b.grave.id)).toBe(true);
    expect((await service.getVisitSummary(b.grave.id)).count).toBe(1);
  });

  test('墓じまいしても連続日数は消えない', async () => {
    const { service } = setup();
    const a = await service.buildGrave(input(), local(2026, 11, 1));
    if (!a.ok) {
      throw new Error('建てられなかった');
    }
    await service.recordVisit(a.grave.id, local(2026, 11, 2));
    await service.closeGrave(a.grave.id);
    expect(service.getStreakDays(local(2026, 11, 2))).toBe(1);
  });

  test('無い墓の墓じまいは false', async () => {
    const { service } = setup();
    expect(await service.closeGrave('none')).toBe(false);
  });
});

describe('2回目以降の初期画面の情報', () => {
  test('墓がなければ null', async () => {
    const { service } = setup();
    expect(await service.getFeaturedGraveInfo(local(2026, 11, 29))).toBeNull();
  });

  test('損額が最大の墓と、順位・墓の数・前回のお参り・連続日数', async () => {
    const { service } = setup();
    await service.buildGrave(input({ lossManYen: 30 }), local(2026, 11, 1));
    const big = await service.buildGrave(input({ lossManYen: 80 }), local(2026, 11, 2));
    await service.buildGrave(input({ lossManYen: 80 }), local(2026, 11, 3));
    if (!big.ok) {
      throw new Error('建てられなかった');
    }
    await service.recordVisit(big.grave.id, local(2026, 11, 28, 22));

    const info = await service.getFeaturedGraveInfo(local(2026, 11, 29));
    // 同額なら建立日が古い方
    expect(info?.grave.id).toBe(big.grave.id);
    expect(info?.rank).toBe(1);
    expect(info?.total).toBe(3);
    expect(info?.visit).toEqual({ count: 1, lastVisitAt: local(2026, 11, 28, 22).getTime() });
    expect(info?.streakDays).toBe(1);
  });
});

describe('全データを消す（開発用）', () => {
  test('墓・お参りログ・アプリ設定をすべて消す', async () => {
    const { service, repo, settings } = setup();
    const a = await service.buildGrave(input(), local(2026, 11, 1));
    if (!a.ok) {
      throw new Error('建てられなかった');
    }
    await service.recordVisit(a.grave.id, local(2026, 11, 2));
    settings.setBgmEnabled(false);
    settings.setSeEnabled(false);
    settings.setAgreedTermsVersion('1');

    await service.deleteAllData();
    expect(repo.graves).toEqual([]);
    expect(repo.logs).toEqual([]);
    expect(settings.getStreakState()).toEqual({ streakDays: 0, lastVisitDate: null });
    expect(settings.getBgmEnabled()).toBe(true);
    expect(settings.getSeEnabled()).toBe(true);
    expect(settings.getAgreedTermsVersion()).toBeNull();
  });
});

describe('アプリ設定', () => {
  test('はじめはBGMも効果音もオン、利用規約は未同意', () => {
    const settings = new SettingsRepository(new InMemoryStorage());
    expect(settings.getBgmEnabled()).toBe(true);
    expect(settings.getSeEnabled()).toBe(true);
    expect(settings.getAgreedTermsVersion()).toBeNull();
    settings.setBgmEnabled(false);
    settings.setSeEnabled(false);
    settings.setAgreedTermsVersion('1');
    expect(settings.getBgmEnabled()).toBe(false);
    expect(settings.getSeEnabled()).toBe(false);
    expect(settings.getAgreedTermsVersion()).toBe('1');
  });

  test('BGMと効果音は別々に保存され、読み直しても保たれる（再起動の代わり）', () => {
    const storage = new InMemoryStorage();
    new SettingsRepository(storage).setBgmEnabled(false);
    const again = new SettingsRepository(storage);
    expect(again.getBgmEnabled()).toBe(false);
    expect(again.getSeEnabled()).toBe(true);
    new SettingsRepository(storage).setSeEnabled(false);
    expect(new SettingsRepository(storage).getSeEnabled()).toBe(false);
    expect(new SettingsRepository(storage).getBgmEnabled()).toBe(false);
  });

  test('前の版の「お鈴の音」がオフなら、効果音もオフとして引き継ぐ', () => {
    const storage = new InMemoryStorage();
    storage.set('soundEnabled', false);
    const settings = new SettingsRepository(storage);
    expect(settings.getSeEnabled()).toBe(false);
    expect(settings.getBgmEnabled()).toBe(true);
    settings.setSeEnabled(true);
    expect(settings.getSeEnabled()).toBe(true);
    expect(storage.getBoolean('soundEnabled')).toBeUndefined();
  });

  test('壊れた値が入っていても、連続日数は0として読む', () => {
    const storage = new InMemoryStorage();
    storage.set('streakDays', -3);
    storage.set('lastVisitDate', 'yesterday');
    expect(new SettingsRepository(storage).getStreakState()).toEqual({ streakDays: 0, lastVisitDate: null });
  });
});
