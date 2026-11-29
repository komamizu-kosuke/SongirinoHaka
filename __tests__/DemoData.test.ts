/**
 * 開発用のデモデータ（30基）のテスト
 */

import { DEMO_GRAVES, seedDemoData } from '../Src/Dev/DemoData';
import { getGraveGrade } from '../Src/Domain/GraveGrade';
import { MAX_GRAVES } from '../Src/Domain/GraveRules';
import { normalizeGraveInput, validateGraveInput } from '../Src/Domain/GraveValidation';
import { GraveService } from '../Src/Data/GraveService';
import { SettingsRepository } from '../Src/Data/SettingsRepository';
import { getStockList } from '../Src/Data/StockListRepository';
import { InMemoryGraveRepository } from '../TestSupport/InMemoryGraveRepository';
import { InMemoryStorage } from '../TestSupport/InMemoryStorage';

const stocks = new Map(getStockList().stocks.map(s => [s.code, s.name]));

describe('デモデータの中身', () => {
  test('30基（上限ちょうど）', () => {
    expect(DEMO_GRAVES.length).toBe(MAX_GRAVES);
  });

  test('内訳：実在17基・架空3基・商品10基', () => {
    const count = (k: string) => DEMO_GRAVES.filter(g => g.kind === k).length;
    expect([count('real'), count('fictional'), count('product')]).toEqual([17, 3, 10]);
  });

  test('すべて入力チェックを通る', () => {
    for (const g of DEMO_GRAVES) {
      expect(validateGraveInput(normalizeGraveInput(g.input))).toEqual({});
    }
  });

  test('実在の銘柄で証券コードがあるものは、内蔵の銘柄一覧と証券コード・名前が一致する', () => {
    const withCode = DEMO_GRAVES.filter(g => g.kind === 'real' && g.input.securityCode);
    expect(withCode.length).toBeGreaterThanOrEqual(14);
    for (const g of withCode) {
      expect(stocks.get(g.input.securityCode as string)).toBe(g.input.productName);
    }
  });

  test('架空の会社と商品は、銘柄一覧にある証券コードを使わない', () => {
    for (const g of DEMO_GRAVES.filter(d => d.kind !== 'real')) {
      if (g.input.securityCode) {
        expect(stocks.has(g.input.securityCode)).toBe(false);
      }
    }
  });

  test('墓格4種がすべて入っている（参は1〜2基）', () => {
    const grades = DEMO_GRAVES.map(g => getGraveGrade(g.input.lossManYen));
    for (const grade of ['normal', 'ichi', 'ni', 'san'] as const) {
      expect(grades).toContain(grade);
    }
    const san = grades.filter(g => g === 'san').length;
    expect(san).toBeGreaterThanOrEqual(1);
    expect(san).toBeLessThanOrEqual(2);
  });

  test('日計り（0ヶ月）を含み、保有期間と建立日がばらついている', () => {
    expect(DEMO_GRAVES.some(g => g.input.holdingMonths === 0)).toBe(true);
    expect(new Set(DEMO_GRAVES.map(g => g.input.holdingMonths)).size).toBeGreaterThan(15);
    expect(new Set(DEMO_GRAVES.map(g => g.builtDaysAgo)).size).toBe(30);
  });

  test('お参りの日は、その墓を建てた日より後', () => {
    for (const g of DEMO_GRAVES) {
      for (const d of g.visitDaysAgo ?? []) {
        expect(d).toBeLessThan(g.builtDaysAgo);
      }
    }
  });
});

describe('デモデータを作る', () => {
  test('30基を作り、お参りの記録と連続日数（昨日まで5日）が入る。利用規約の同意は残る', async () => {
    const settings = new SettingsRepository(new InMemoryStorage());
    settings.setAgreedTermsVersion('1.0');
    const repo = new InMemoryGraveRepository();
    const service = new GraveService(repo, settings);
    // 前から入っていた墓は消える
    await service.buildGrave({ ...DEMO_GRAVES[0].input }, new Date(2026, 0, 1));

    const now = new Date(2026, 10, 29, 12, 0);
    expect(await seedDemoData(service, now)).toBe(30);
    expect(repo.graves.length).toBe(30);
    expect(repo.logs.length).toBe(DEMO_GRAVES.reduce((n, g) => n + (g.visitDaysAgo?.length ?? 0), 0));
    expect(service.getStreakDays(now)).toBe(5);
    expect(settings.getAgreedTermsVersion()).toBe('1.0');
    expect(await service.canBuildMore()).toBe(false);
  });
});
