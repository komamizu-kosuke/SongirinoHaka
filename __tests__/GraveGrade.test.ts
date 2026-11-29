/**
 * 墓格の境界のテスト（境界の金額ちょうどは上の墓格）
 * 普通：〜50万未満 / 壱：50万〜500万未満 / 弐：500万〜1000万未満 / 参：1000万以上
 */

import { getGraveGrade, GRAVE_GRADE_THRESHOLD } from '../Src/Domain/GraveGrade';

describe('getGraveGrade', () => {
  test.each([
    [1, 'normal'],
    [49, 'normal'],
    [50, 'ichi'],
    [499, 'ichi'],
    [500, 'ni'],
    [999, 'ni'],
    [1000, 'san'],
    [999999, 'san'],
  ])('%i万円 は %s', (loss, expected) => {
    expect(getGraveGrade(loss)).toBe(expected);
  });

  test('区切りの金額（万円）', () => {
    expect(GRAVE_GRADE_THRESHOLD).toEqual({ ichi: 50, ni: 500, san: 1000 });
  });
});
