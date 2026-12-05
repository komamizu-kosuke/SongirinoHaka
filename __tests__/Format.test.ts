/**
 * 表示用の書式と、墓の表示情報のテスト
 */

import type { Grave } from '../Src/Domain/Grave';
import { formatDateTime, formatLoss, withCommas } from '../Src/Domain/Format';
import { toGraveScene } from '../Src/Graveyard/GraveScene';
import { fromJst } from '../Src/Domain/JapanTime';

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
  expect(formatDateTime(fromJst(2026, 1, 5, 7, 3).getTime())).toBe('2026/01/05 07:03');
});

describe('墓の表示情報', () => {
  const grave: Grave = {
    id: 'g',
    kind: 'stock',
    securityCode: '9999',
    productName: '架空ホールディングス',
    graveName: '架空ＨＤ',
    causeOfDeath: '決算跨ぎ',
    holdingMonths: 16,
    lossManYen: 480,
    will: '含み損は、含まれていない。',
    cutDate: '2026-11-29',
    createdAt: 0,
  };

  test('墓石の名前・台に刻む2行（銘柄名と損切り額）・墓格', () => {
    const scene = toGraveScene(grave, 12);
    expect(scene.grade).toBe('ichi');
    expect(scene.visitCount).toBe(12);
    expect(scene.baseName).toBe('架空ＨＤ');
    expect(scene.suffix).toBe('株之墓');
    expect(scene.productName).toBe('架空ホールディングス');
    expect(scene.lossText).toBe('損切り額　−480万円');
  });

  test.each([
    ['stock', '株之墓'],
    ['fund', '之墓'],
    ['other', '之墓'],
  ] as const)('種類 %s の墓は「%s」', (kind, suffix) => {
    expect(toGraveScene({ ...grave, kind }, 0).suffix).toBe(suffix);
  });
});