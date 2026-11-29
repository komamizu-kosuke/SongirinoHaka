/**
 * 墓名の自動作成（「（銘柄名）之墓」、8文字以内 ＝ 銘柄名の部分は6文字以内）
 *
 * 省略の順番
 * 1. 定番の略し方を当てはめる（ABBREVIATIONS。あとで追加できる）
 * 2. それでも6文字を超えるときは、6文字以内で、言葉の切れ目で切る
 *    切れ目 ＝ 文字の種類（漢字・ひらがな・カタカナ・英数字・記号）が変わる位置、「・」や空白の位置、
 *             略し方を当てはめた語の前後
 * 3. 切れ目が見つからないときだけ、先頭の6文字で切る
 * 4. 英数字は全角にする（縦書きで1文字ずつ立てるため）。空白は外す
 * 縦書きで長音記号やかっこを回すのは、描画の側（刻字の層）で行う
 */

export const MAX_GRAVE_NAME_LENGTH = 8;
const SUFFIX = '之墓';
// 銘柄名の部分の上限
const MAX_BASE_LENGTH = MAX_GRAVE_NAME_LENGTH - SUFFIX.length;

/**
 * 定番の略し方（上から順に当てはめる。長い語を先に書く）
 * 置き換え後が空文字のものは、その語を外す
 */
export const ABBREVIATIONS: ReadonlyArray<readonly [string, string]> = [
  ['フィナンシャル・グループ', 'FG'],
  ['フィナンシャルグループ', 'FG'],
  ['ホールディングス', 'HD'],
  ['コーポレーション', 'コーポ'],
  ['グループ', 'G'],
  ['株式会社', ''],
  ['（株）', ''],
  ['(株)', ''],
  ['㈱', ''],
];

type CharKind = 'kanji' | 'hiragana' | 'katakana' | 'alnum' | 'other';

// 文字の種類
function charKind(ch: string): CharKind {
  if (/^[0-9A-Za-z０-９Ａ-Ｚａ-ｚ]$/u.test(ch)) {
    return 'alnum';
  }
  if (/^[ぁ-ゟ]$/u.test(ch)) {
    return 'hiragana';
  }
  if (/^[㐀-䶿一-鿿豈-﫿\u{20000}-\u{3FFFF}々〆ヶヵ]$/u.test(ch)) {
    return 'kanji';
  }
  if (/^[ァ-ヺー-ヿㇰ-ㇿｦ-ﾟ]$/u.test(ch)) {
    return 'katakana';
  }
  return 'other';
}

const SPACE = /^[\s　]$/u;
const DOT = /^[・･]$/u;

// 1文字と、その前で切ってよいか
type Unit = { ch: string; breakBefore: boolean };

// 銘柄名を、略し方を当てはめながら1文字ずつに分け、切れ目の印を付ける
function toUnits(productName: string): Unit[] {
  const units: Unit[] = [];
  let pendingBreak = false;

  const pushText = (text: string) => {
    for (const ch of Array.from(text)) {
      if (SPACE.test(ch)) {
        // 空白は外し、そこを切れ目にする
        pendingBreak = true;
        continue;
      }
      const prev = units[units.length - 1];
      const kindChanged = prev !== undefined && charKind(prev.ch) !== charKind(ch);
      if (DOT.test(ch)) {
        // 「・」は残すが、その前後を切れ目にする
        units.push({ ch: '・', breakBefore: true });
        pendingBreak = true;
        continue;
      }
      units.push({ ch, breakBefore: pendingBreak || kindChanged });
      pendingBreak = false;
    }
  };

  const pushAbbreviation = (replacement: string) => {
    Array.from(replacement).forEach((ch, i) => units.push({ ch, breakBefore: i === 0 }));
    pendingBreak = true;
  };

  // 略す語を、長いものから順に探す
  let rest = productName;
  while (rest.length > 0) {
    let hitIndex = -1;
    let hit: readonly [string, string] | null = null;
    for (const pair of ABBREVIATIONS) {
      const i = rest.indexOf(pair[0]);
      if (i >= 0 && (hitIndex < 0 || i < hitIndex)) {
        hitIndex = i;
        hit = pair;
      }
    }
    if (!hit) {
      pushText(rest);
      break;
    }
    pushText(rest.slice(0, hitIndex));
    pushAbbreviation(hit[1]);
    rest = rest.slice(hitIndex + hit[0].length);
  }
  return units;
}

// 文字数（絵文字などの組み合わせ文字も1文字として数える）
export function countChars(text: string): number {
  return Array.from(text).length;
}

// 半角の英数字と記号（& など）を全角にする（縦書きで1文字ずつ立てるため）
export function toFullWidthAlnum(text: string): string {
  return text.replace(/[!-~]/g, ch => String.fromCharCode(ch.charCodeAt(0) + 0xfee0));
}

// 先頭に残ってはいけない文字（「・」と閉じかっこ）と、末尾に残ってはいけない文字（「・」と開きかっこ）
const BAD_HEAD = /^[・･）)」』】］〕〉》｝}]$/u;
const BAD_TAIL = /^[・･（(「『【［〔〈《｛{]$/u;

// 先頭と末尾の「・」や、切ったあとに残ったかっこを外す（例：「金地金（」→「金地金」）
function trimDots(units: Unit[]): Unit[] {
  let start = 0;
  let end = units.length;
  while (start < end && BAD_HEAD.test(units[start].ch)) {
    start += 1;
  }
  while (end > start && BAD_TAIL.test(units[end - 1].ch)) {
    end -= 1;
  }
  return units.slice(start, end);
}

// 銘柄名から墓名を作る
export function makeGraveName(productName: string): string {
  let units = trimDots(toUnits(productName.trim()));

  if (units.length > MAX_BASE_LENGTH) {
    // 6文字以内で、いちばん後ろの切れ目を探す
    let cut = -1;
    for (let i = 1; i <= MAX_BASE_LENGTH; i++) {
      if (units[i].breakBefore) {
        cut = i;
      }
    }
    units = trimDots(units.slice(0, cut > 0 ? cut : MAX_BASE_LENGTH));
  }

  let base = units.map(u => u.ch).join('');
  if (base === '') {
    // 略すと何も残らない名前（例：「株式会社」だけ）は、元の名前の先頭を使う
    base = Array.from(productName.replace(/[\s　]/gu, '')).slice(0, MAX_BASE_LENGTH).join('');
  }
  return toFullWidthAlnum(base) + SUFFIX;
}
