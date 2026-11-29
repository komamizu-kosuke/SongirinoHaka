/**
 * 墓名のテスト
 * - 墓に刻む名前の案（最大7文字）：会社の形の言葉は外す → 7文字以内ならそのまま → 超えるときだけ略し方 → 言葉の切れ目 → 先頭7文字
 * - 完成した墓名：墓に刻む名前 ＋ 種類の言葉（株式は株之墓、投資信託とその他は之墓）
 * - 利用者が入力した名前のそろえ方（英数字と記号は全角）
 */

import { fullGraveName, GRAVE_SUFFIX } from '../Src/Domain/GraveKind';
import { countChars, makeGraveName, normalizeEngravedName, toFullWidthAlnum } from '../Src/Domain/GraveName';

describe('墓に刻む名前の案（最大7文字）', () => {
  test.each([
    // 7文字以内は、そのまま
    ['レーザーテック', 'レーザーテック'],
    ['トヨタ自動車', 'トヨタ自動車'],
    ['ソニーグループ', 'ソニーグループ'],
    ['区分マンション', '区分マンション'],
    ['金', '金'],
    ['ABC 123', 'ＡＢＣ　１２３'],
    // 会社の形の言葉は、いつも外す
    ['株式会社ネオ架空銀行', 'ネオ架空銀行'],
    ['(株)架空', '架空'],
    ['（株）架空', '架空'],
    ['㈱架空', '架空'],
    // 7文字を超えるときは、略し方を当てはめる
    ['三菱UFJフィナンシャル・グループ', '三菱ＵＦＪＦＧ'],
    ['トライアルホールディングス', 'トライアルＨＤ'],
    ['ソフトバンクグループ', 'ソフトバンクＧ'],
    ['𠮷野家ホールディングス', '𠮷野家ＨＤ'],
    ['eMAXIS Slim 全世界株式（オール・カントリー）', 'オルカン'],
    ['eMAXIS Slim 米国株式（S&P500）', 'Ｓ＆Ｐ５００'],
    // 略しても長いときは、7文字以内の言葉の切れ目で切る
    ['パナソニック ホールディングス', 'パナソニック'],
    ['MS&ADインシュアランスグループHD', 'ＭＳ＆ＡＤ'],
    ['セブン&アイ・ホールディングス', 'セブン＆アイ'],
    ['楽天・全米株式インデックス・ファンド', '楽天・全米株式'],
    ['オルカン・全世界株式', 'オルカン'],
    ['東京エレクトロン', '東京'],
    ['Veritas In Silico', 'Ｖｅｒｉｔａｓ'],
    // 閉じていないかっこは残さない
    ['金地金（1kgバー）', '金地金'],
    // 切れ目が無いときだけ、先頭の7文字
    ['あいうえおかきくけこ', 'あいうえおかき'],
    ['ＡＢＣＤＥＦＧＨＩＪ', 'ＡＢＣＤＥＦＧ'],
  ])('%s → %s', (name, expected) => {
    expect(makeGraveName(name)).toBe(expected);
  });

  test('前後の空白は外す', () => {
    expect(makeGraveName('  トヨタ自動車　')).toBe('トヨタ自動車');
  });

  test('外すと何も残らない名前は、元の名前の先頭を使う', () => {
    expect(makeGraveName('株式会社')).toBe('株式会社');
  });

  test('どんな銘柄名でも7文字以内', () => {
    const names = [
      'あ'.repeat(40),
      '超長い名前のホールディングス株式会社',
      '・・・・・・・・・',
      'A・B・C・D・E・F・G・H',
      'eMAXIS Slim バランス（8資産均等型）',
      '日経225連動型上場投資信託',
    ];
    for (const n of names) {
      expect(countChars(makeGraveName(n))).toBeLessThanOrEqual(7);
    }
  });
});

describe('完成した墓名（種類の言葉が付く）', () => {
  test.each([
    ['レーザーテック', 'stock', 'レーザーテック株之墓'],
    ['三菱ＵＦＪＦＧ', 'stock', '三菱ＵＦＪＦＧ株之墓'],
    ['オルカン', 'fund', 'オルカン之墓'],
    ['Ｓ＆Ｐ５００', 'fund', 'Ｓ＆Ｐ５００之墓'],
    ['金', 'other', '金之墓'],
    ['区分マンション', 'other', '区分マンション之墓'],
  ] as const)('%s ＋ %s → %s', (base, kind, expected) => {
    expect(fullGraveName(base, kind)).toBe(expected);
  });

  test('いちばん長い墓名は10文字（7文字＋株之墓）', () => {
    expect(countChars(fullGraveName('レーザーテック', 'stock'))).toBe(10);
    expect(GRAVE_SUFFIX).toEqual({ stock: '株之墓', fund: '之墓', other: '之墓' });
  });
});

describe('利用者が入力した名前のそろえ方', () => {
  test.each([
    ['  オルカン ', 'オルカン'],
    ['S&P500', 'Ｓ＆Ｐ５００'],
    ['abc 1', 'ａｂｃ　１'],
    ['ＡＢＣ', 'ＡＢＣ'],
  ])('%s → %s', (input, expected) => {
    expect(normalizeEngravedName(input)).toBe(expected);
  });

  test('半角の英数字と記号だけを全角にする', () => {
    expect(toFullWidthAlnum('7203 abc・ー')).toBe('７２０３ ａｂｃ・ー');
  });
});
