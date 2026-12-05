/**
 * 損切り日（年月日の文字）のテスト
 */

import { checkCutDate, cutDateOf, formatCutDate, parseCutDate, toCutDate } from '../Src/Domain/CutDate';
import { fromJst } from '../Src/Domain/JapanTime';

describe('損切り日', () => {
  test('年月日から「2026-01-05」の形にする', () => {
    expect(toCutDate(2026, 1, 5)).toBe('2026-01-05');
  });

  test('今日の日付は日本時間で決める', () => {
    expect(cutDateOf(fromJst(2026, 11, 29, 0, 0))).toBe('2026-11-29');
    expect(cutDateOf(fromJst(2026, 11, 29, 23, 59))).toBe('2026-11-29');
  });

  test('暦に無い日・形の違う文字は受け付けない', () => {
    expect(parseCutDate('2026-02-29')).toBeNull();
    expect(parseCutDate('2028-02-29')).toEqual({ year: 2028, month: 2, day: 29 });
    expect(parseCutDate('2026-13-01')).toBeNull();
    expect(parseCutDate('2026-1-5')).toBeNull();
    expect(parseCutDate('')).toBeNull();
    expect(parseCutDate("x'); DROP TABLE graves; --")).toBeNull();
  });

  test('1900年から今日まで。未来は選べない', () => {
    const now = fromJst(2026, 11, 29, 12, 0);
    expect(checkCutDate('2026-11-29', now)).toBeUndefined();
    expect(checkCutDate('1900-01-01', now)).toBeUndefined();
    expect(checkCutDate('1899-12-31', now)).toBeDefined();
    expect(checkCutDate('2026-11-30', now)).toBeDefined();
    // 今日が分からないときは、未来かどうかは確かめない
    expect(checkCutDate('2099-01-01')).toBeUndefined();
    expect(checkCutDate('2026-02-30', now)).toBeDefined();
  });

  test('表示は「2026/11/29」', () => {
    expect(formatCutDate('2026-11-29')).toBe('2026/11/29');
  });
});
