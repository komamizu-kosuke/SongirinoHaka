/**
 * 開発用のテストの墓のテスト
 */

import { TEST_GRAVES } from '../Src/Dev/TestGraves';
import { countChars } from '../Src/Domain/GraveName';
import { GRAVE_LIMITS, normalizeGraveInput, validateGraveInput } from '../Src/Domain/GraveValidation';
import { getStockList } from '../Src/Data/StockListRepository';

test('すべて入力チェックを通る', () => {
  for (const g of TEST_GRAVES) {
    expect(validateGraveInput(normalizeGraveInput(g))).toEqual({});
  }
});

test('最後の墓は、すべての項目がちょうど最大の文字数・最大の値', () => {
  const g = TEST_GRAVES[TEST_GRAVES.length - 1];
  expect(countChars(g.productName)).toBe(GRAVE_LIMITS.productName);
  expect(countChars(g.graveName)).toBe(GRAVE_LIMITS.graveName);
  expect(countChars(g.causeOfDeath)).toBe(GRAVE_LIMITS.causeOfDeath);
  expect(countChars(g.will ?? '')).toBe(GRAVE_LIMITS.will);
  expect(g.holdingMonths).toBe(GRAVE_LIMITS.maxHoldingMonths);
  expect(g.lossManYen).toBe(GRAVE_LIMITS.maxLossManYen);
  expect(g.securityCode).toHaveLength(4);
  // 架空の証券コード（銘柄一覧に無い）
  expect(getStockList().stocks.some(s => s.code === g.securityCode)).toBe(false);
});
