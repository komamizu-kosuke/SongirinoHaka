/**
 * 100基の上限と、最大の墓の選び方・並び順・損額の合計のテスト
 */

import type { Grave } from '../Src/Domain/Grave';
import {
  canBuildGrave,
  getLossRank,
  MAX_GRAVES,
  totalLossManYen,
  pickFeaturedGrave,
  sortGraves,
} from '../Src/Domain/GraveRules';

const grave = (id: string, lossManYen: number, createdAt: number): Grave => ({
  id,
  kind: 'stock',
  securityCode: null,
  productName: id,
  graveName: `${id}之墓`,
  causeOfDeath: '死因',
  holdingMonths: 0,
  lossManYen,
  will: null,
  cutDate: '2026-01-15',
  createdAt,
});

describe('100基の上限', () => {
  test('上限は100', () => {
    expect(MAX_GRAVES).toBe(100);
  });
  test.each([
    [0, true],
    [99, true],
    [100, false],
    [101, false],
  ])('%i基のとき建てられるか：%s', (count, expected) => {
    expect(canBuildGrave(count)).toBe(expected);
  });
});

describe('最大の墓の選び方', () => {
  test('墓がなければ null', () => {
    expect(pickFeaturedGrave([])).toBeNull();
  });

  test('損額が最大の墓を選ぶ', () => {
    const list = [grave('a', 80, 1), grave('b', 300, 2), grave('c', 120, 3)];
    expect(pickFeaturedGrave(list)?.id).toBe('b');
  });

  test('同額なら建立日が古い方を選ぶ（並びの順に関係なく）', () => {
    const newer = grave('new', 500, 2000);
    const older = grave('old', 500, 1000);
    expect(pickFeaturedGrave([newer, older])?.id).toBe('old');
    expect(pickFeaturedGrave([older, newer])?.id).toBe('old');
  });

  test('損額も建立日も同じなら、毎回同じ墓を選ぶ', () => {
    const x = grave('x', 500, 1000);
    const y = grave('y', 500, 1000);
    expect(pickFeaturedGrave([y, x])?.id).toBe('x');
    expect(pickFeaturedGrave([x, y])?.id).toBe('x');
  });
});

describe('並び順と順位', () => {
  const list = [grave('a', 80, 1), grave('b', 300, 5), grave('c', 300, 2), grave('d', 1, 9)];

  test('損額の大きい順、同額なら建立日の古い順', () => {
    expect(sortGraves(list).map(g => g.id)).toEqual(['c', 'b', 'a', 'd']);
  });

  test('元の配列は変えない', () => {
    sortGraves(list);
    expect(list.map(g => g.id)).toEqual(['a', 'b', 'c', 'd']);
  });

  test('損額の順位', () => {
    expect(getLossRank(list, 'c')).toBe(1);
    expect(getLossRank(list, 'd')).toBe(4);
    expect(getLossRank(list, 'none')).toBeNull();
  });
});

describe('損額の合計', () => {
  test('墓がなければ0', () => {
    expect(totalLossManYen([])).toBe(0);
  });
  test('すべての墓の損額を足す', () => {
    expect(totalLossManYen([grave('a', 80, 1), grave('b', 15000, 2), grave('c', 1, 3)])).toBe(15081);
  });
  test('100基すべてが最大の損額でも、正しく足せる', () => {
    const all = Array.from({ length: 100 }, (_, i) => grave(String(i), 999999, i));
    expect(totalLossManYen(all)).toBe(99999900);
  });
});
