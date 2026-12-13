/**
 * 入力まわりのテスト：保有期間、入力チェック（墓名の自動作成は GraveName.test.ts）
 */

import type { GraveInput } from '../Src/Domain/Grave';

import {
  isValidGraveInput,
  normalizeGraveInput,
  normalizeSecurityCode,
  validateGraveInput,
} from '../Src/Domain/GraveValidation';
import {
  formatHoldingPeriod,
  fromHoldingMonths,
  MAX_HOLDING_MONTHS,
  toHoldingMonths,
} from '../Src/Domain/HoldingPeriod';

describe('保有期間', () => {
  test('1ヶ月未満（日計り含む）は0ヶ月', () => {
    expect(toHoldingMonths({ kind: 'underMonth', years: 3, months: 5 })).toBe(0);
  });

  test('1年未満は1〜11ヶ月だけ', () => {
    expect(toHoldingMonths({ kind: 'underYear', years: 0, months: 1 })).toBe(1);
    expect(toHoldingMonths({ kind: 'underYear', years: 0, months: 11 })).toBe(11);
    expect(toHoldingMonths({ kind: 'underYear', years: 0, months: 0 })).toBeNull();
    expect(toHoldingMonths({ kind: 'underYear', years: 0, months: 12 })).toBeNull();
  });

  test('1年以上は 年×12＋月（1〜50年、0〜11ヶ月）', () => {
    expect(toHoldingMonths({ kind: 'overYear', years: 1, months: 0 })).toBe(12);
    expect(toHoldingMonths({ kind: 'overYear', years: 2, months: 5 })).toBe(29);
    expect(toHoldingMonths({ kind: 'overYear', years: 50, months: 11 })).toBe(MAX_HOLDING_MONTHS);
    expect(toHoldingMonths({ kind: 'overYear', years: 0, months: 5 })).toBeNull();
    expect(toHoldingMonths({ kind: 'overYear', years: 51, months: 0 })).toBeNull();
    expect(toHoldingMonths({ kind: 'overYear', years: 1, months: 1.5 })).toBeNull();
  });

  test('月数から選択の状態に戻せる', () => {
    expect(fromHoldingMonths(0)).toEqual({ kind: 'underMonth', years: 0, months: 0 });
    expect(fromHoldingMonths(7)).toEqual({ kind: 'underYear', years: 0, months: 7 });
    expect(fromHoldingMonths(29)).toEqual({ kind: 'overYear', years: 2, months: 5 });
  });

  test('表示用の文字', () => {
    expect(formatHoldingPeriod(0)).toBe('1ヶ月未満');
    expect(formatHoldingPeriod(3)).toBe('3ヶ月');
    expect(formatHoldingPeriod(24)).toBe('2年');
    expect(formatHoldingPeriod(29)).toBe('2年5ヶ月');
  });
});

describe('入力チェック', () => {
  const valid: GraveInput = {
    kind: 'stock',
    securityCode: '7203',
    productName: '架空ホールディングス',
    graveName: '架空ＨＤ',
    causeOfDeath: '決算またぎ',
    holdingMonths: 14,
    lossManYen: 80,
    will: '握力が足りなかった',
    cutDate: '2026-11-29',
  };

  test('正しい入力はエラーなし', () => {
    expect(validateGraveInput(valid)).toEqual({});
    expect(isValidGraveInput(valid)).toBe(true);
  });

  test('証券コードは英数字4桁。空欄でもよい', () => {
    expect(validateGraveInput({ ...valid, securityCode: '130A' }).securityCode).toBeUndefined();
    expect(validateGraveInput({ ...valid, securityCode: null }).securityCode).toBeUndefined();
    expect(validateGraveInput({ ...valid, securityCode: '720' }).securityCode).toBeDefined();
    expect(validateGraveInput({ ...valid, securityCode: '72031' }).securityCode).toBeDefined();
    expect(validateGraveInput({ ...valid, securityCode: "1';-" }).securityCode).toBeDefined();
  });

  test('証券コードは全角・小文字でも、そろえれば通る', () => {
    expect(normalizeSecurityCode(' １３０ａ ')).toBe('130A');
  });

  test.each([
    ['productName', 40],
    ['graveName', 7],
    ['causeOfDeath', 25],
  ] as const)('%s は必須で %i 文字まで', (field, max) => {
    expect(validateGraveInput({ ...valid, [field]: 'あ'.repeat(max) })[field]).toBeUndefined();
    expect(validateGraveInput({ ...valid, [field]: 'あ'.repeat(max + 1) })[field]).toBeDefined();
    expect(validateGraveInput({ ...valid, [field]: '' })[field]).toBeDefined();
  });

  test('遺言は空欄でよく、60文字まで', () => {
    expect(validateGraveInput({ ...valid, will: null }).will).toBeUndefined();
    expect(validateGraveInput({ ...valid, will: 'あ'.repeat(60) }).will).toBeUndefined();
    expect(validateGraveInput({ ...valid, will: 'あ'.repeat(61) }).will).toBeDefined();
  });

  test('上限を超えたときの文言は「○文字以内」だけ', () => {
    const over = { productName: 41, graveName: 8, causeOfDeath: 26, will: 61 };
    const long = Object.fromEntries(Object.entries(over).map(([k, n]) => [k, 'あ'.repeat(n)]));
    expect(validateGraveInput({ ...valid, ...long })).toEqual({
      productName: '40文字以内',
      graveName: '7文字以内',
      causeOfDeath: '25文字以内',
      will: '60文字以内',
    });
  });

  test('絵文字は1文字として数える', () => {
    expect(validateGraveInput({ ...valid, graveName: '😭'.repeat(7) }).graveName).toBeUndefined();
  });

  test.each([
    [1, true],
    [999999, true],
    [0, false],
    [-5, false],
    [1000000, false],
    [1.5, false],
    [NaN, false],
  ])('損額 %d：%s', (loss, ok) => {
    expect(validateGraveInput({ ...valid, lossManYen: loss }).lossManYen === undefined).toBe(ok);
  });

  test.each([
    [0, true],
    [MAX_HOLDING_MONTHS, true],
    [-1, false],
    [MAX_HOLDING_MONTHS + 1, false],
    [2.5, false],
  ])('保有期間 %dヶ月：%s', (months, ok) => {
    expect(validateGraveInput({ ...valid, holdingMonths: months }).holdingMonths === undefined).toBe(ok);
  });

  test('前後の空白は外し、空欄は null にそろえる', () => {
    const n = normalizeGraveInput({ ...valid, securityCode: '  ', productName: ' 架空 ', will: '   ' });
    expect(n.securityCode).toBeNull();
    expect(n.productName).toBe('架空');
    expect(n.will).toBeNull();
    // 空白だけの必須項目はエラー
    expect(validateGraveInput(normalizeGraveInput({ ...valid, causeOfDeath: '　 ' })).causeOfDeath).toBeDefined();
  });
});
