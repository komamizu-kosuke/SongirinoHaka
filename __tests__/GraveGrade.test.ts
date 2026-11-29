/**
 * 墓格の境界のテスト（境界の金額ちょうどは上の墓格）
 */

import { getGraveGrade } from '../Src/Domain/GraveGrade';

describe('getGraveGrade', () => {
  test.each([
    [1, 'normal'],
    [99, 'normal'],
    [100, 'ichi'],
    [999, 'ichi'],
    [1000, 'ni'],
    [9999, 'ni'],
    [10000, 'san'],
    [999999, 'san'],
  ])('%i万円 は %s', (loss, expected) => {
    expect(getGraveGrade(loss)).toBe(expected);
  });
});
