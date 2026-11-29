/**
 * 墓名の自動作成（「（銘柄名）之墓」、8文字以内）
 * 1. よくある語を短くする：ホールディングス→ＨＤ、コーポレーション→コーポ、株式会社・(株)・㈱ は外す
 * 2. 空白を外し、半角の英数字を全角にする（縦書きで1文字ずつ立てるため）
 * 3. それでも「之墓」を付けて8文字を超えるなら、銘柄名を先頭から6文字で切る
 * 縦書きで長音記号やかっこを回すのは、描画の側（刻字の層）で行う
 */

export const MAX_GRAVE_NAME_LENGTH = 8;
const SUFFIX = '之墓';

// 短くする語（上から順に置き換える）
const ABBREVIATIONS: [RegExp, string][] = [
  [/ホールディングス/g, 'HD'],
  [/コーポレーション/g, 'コーポ'],
  [/株式会社/g, ''],
  [/[(（]株[)）]/g, ''],
  [/㈱/g, ''],
];

// 文字数（絵文字などの組み合わせ文字も1文字として数える）
export function countChars(text: string): number {
  return Array.from(text).length;
}

// 半角の英数字を全角にする
export function toFullWidthAlnum(text: string): string {
  return text.replace(/[0-9A-Za-z]/g, ch =>
    String.fromCharCode(ch.charCodeAt(0) + 0xfee0),
  );
}

// 銘柄名から墓名を作る
export function makeGraveName(productName: string): string {
  let base = productName;
  for (const [pattern, replacement] of ABBREVIATIONS) {
    base = base.replace(pattern, replacement);
  }
  base = toFullWidthAlnum(base.replace(/[\s　]/g, ''));
  const maxBase = MAX_GRAVE_NAME_LENGTH - SUFFIX.length;
  if (countChars(base) > maxBase) {
    base = Array.from(base).slice(0, maxBase).join('');
  }
  return base + SUFFIX;
}
