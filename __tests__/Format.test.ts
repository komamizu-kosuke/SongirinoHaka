/**
 * 表示用の書式と、墓の表示情報のテスト
 */

import type { Grave } from '../Src/Domain/Grave';
import { formatDateTime, formatLoss, withCommas } from '../Src/Domain/Format';
import { toGraveScene } from '../Src/Graveyard/GraveScene';

describe('損額の表示', () => {
  test.each([
    [1, '−1万円'],
    [80, '−80万円'],
    [3200, '−3,200万円'],
    [9999, '−9,999万円'],
    [10000, '−1億円'],
    [18000, '−1億8,000万円'],
    [999999, '−99億9,999万円'],
  ])('%i万円 → %s', (loss, expected) => {
    expect(formatLoss(loss)).toBe(expected);
  });

  test('カンマ', () => {
    expect(withCommas(0)).toBe('0');
    expect(withCommas(1234567)).toBe('1,234,567');
  });
});

test('日時の表示（端末の時刻）', () => {
  expect(formatDateTime(new Date(2026, 0, 5, 7, 3).getTime())).toBe('2026/01/05 07:03');
});

describe('墓の表示情報', () => {
  const grave: Grave = {
    id: 'g',
    securityCode: '9999',
    productName: '架空ホールディングス',
    graveName: '架空ＨＤ之墓',
    causeOfDeath: '決算跨ぎ',
    holdingMonths: 16,
    lossManYen: 480,
    will: '含み損は、含まれていない。',
    createdAt: 0,
  };

  test('台に刻む5行と墓格', () => {
    const scene = toGraveScene(grave, 12);
    expect(scene.grade).toBe('ichi');
    expect(scene.visitCount).toBe(12);
    expect(scene.rows.map(r => [r.label, r.value])).toEqual([
      ['銘柄', '9999 架空ホールディングス'],
      ['死因', '決算跨ぎ'],
      ['保有期間', '1年4ヶ月'],
      ['損額', '−480万円'],
      ['遺言', '「含み損は、含まれていない。」'],
    ]);
    expect(scene.rows.find(r => r.label === '損額')?.accent).toBe(true);
  });

  test('証券コードと遺言が無いとき', () => {
    const scene = toGraveScene({ ...grave, securityCode: null, will: null }, 0);
    expect(scene.rows.map(r => r.label)).toEqual(['銘柄', '死因', '保有期間', '損額']);
    expect(scene.rows[0].value).toBe('架空ホールディングス');
  });
});
