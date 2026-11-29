/**
 * 墓に刻む名前（墓名の「銘柄名の部分」）の案を作る
 * 墓に刻む名前は利用者が決める（最大7文字・必須）。ここで作るのは、入力欄に最初に入れておく案
 * 後ろの「株之墓」「口之墓」「之墓」は種類から決まる（GraveKind.ts）
 *
 * 案の作り方
 * 1. 「株式会社」「(株)」などは、いつも外す（会社の形の言葉で、銘柄の名前ではないため）
 * 2. 7文字以内なら、そのまま使う（例：レーザーテック）
 * 3. 7文字を超えるときだけ、省略する
 *    ① 定番の略し方を当てはめる（ABBREVIATIONS。あとで追加できる）
 *    ② それでも長いときは、7文字以内で、言葉の切れ目で切る
 *       切れ目 ＝ 文字の種類（漢字・ひらがな・カタカナ・英数字・記号）が変わる位置、「・」や空白の位置、
 *                略し方を当てはめた語の前後
 *    ③ 切れ目が見つからないときだけ、先頭の7文字で切る
 * 4. 英数字と記号は全角にする（縦書きで1文字ずつ立てるため）。英単語の間の空白は全角の空白で残し、それ以外の空白は外す
 * 縦書きで長音記号やかっこを回すのは、描画の側（刻字の層）で行う
 */
// 墓に刻む名前の上限（後ろの「株之墓」などを付けて最大10文字）
export const MAX_GRAVE_BASE_LENGTH = 7;

/**
 * 定番の略し方（7文字を超えるときに、上から順に当てはめる。長い語を先に書く）
 * 置き換え後が空文字のものは、その語を外す（これは長さに関係なく、いつも外す）
 */
export const ABBREVIATIONS: ReadonlyArray<readonly [string, string]> = [
  ['eMAXIS Slim 全世界株式（オール・カントリー）', 'オルカン'],
  ['eMAXIS Slim 米国株式（S&P500）', 'S&P500'],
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

// いつも外す語（会社の形の言葉）
const ALWAYS_REMOVED = ABBREVIATIONS.filter(([, to]) => to === '');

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
// 英単語の間に残す空白
const WORD_SPACE = '　';

// 1文字と、その前で切ってよいか
type Unit = { ch: string; breakBefore: boolean };

// 銘柄名を、略し方を当てはめながら1文字ずつに分け、切れ目の印を付ける
function toUnits(productName: string, rules: ReadonlyArray<readonly [string, string]>): Unit[] {
  const units: Unit[] = [];
  let pendingBreak = false;
  let pendingSpace = false;

  const pushText = (text: string) => {
    for (const ch of Array.from(text)) {
      if (SPACE.test(ch)) {
        // 空白は切れ目にする。英単語どうしの間なら、あとで全角の空白として残す
        pendingBreak = true;
        pendingSpace = true;
        continue;
      }
      const prev = units[units.length - 1];
      if (pendingSpace && prev !== undefined && charKind(prev.ch) === 'alnum' && charKind(ch) === 'alnum') {
        units.push({ ch: WORD_SPACE, breakBefore: true });
      }
      pendingSpace = false;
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
    pendingSpace = false;
  };

  // 略す語を、文字列の前から順に探す
  let rest = productName;
  while (rest.length > 0) {
    let hitIndex = -1;
    let hit: readonly [string, string] | null = null;
    for (const pair of rules) {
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

// 利用者が入力した「墓に刻む名前」をそろえる：前後の空白を外し、英数字と記号を全角、半角の空白を全角にする
export function normalizeEngravedName(text: string): string {
  return toFullWidthAlnum(text.trim()).replace(/ /g, '\u3000');
}

// 先頭に残ってはいけない文字（「・」・空白・閉じかっこ）と、末尾に残ってはいけない文字（「・」・空白・開きかっこ）
const BAD_HEAD = /^[・･　）)」』】］〕〉》｝}]$/u;
const BAD_TAIL = /^[・･　（(「『【［〔〈《｛{]$/u;

// 先頭と末尾の「・」や空白、切ったあとに残ったかっこを外す（例：「金地金（」→「金地金」）
function trimEdges(units: Unit[]): Unit[] {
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

const OPEN_BRACKET = /^[（(「『【［〔〈《｛{]$/u;
const CLOSE_BRACKET = /^[）)」』】］〕〉》｝}]$/u;

// 切ったあとに、閉じていない開きかっこが残ったら、そのかっこの前で切る（例：「金地金（１ｋｇ」→「金地金」）
function dropUnclosedBracket(units: Unit[]): Unit[] {
  let depth = 0;
  let openAt = -1;
  units.forEach((u, i) => {
    if (OPEN_BRACKET.test(u.ch)) {
      if (depth === 0) {
        openAt = i;
      }
      depth += 1;
    } else if (CLOSE_BRACKET.test(u.ch) && depth > 0) {
      depth -= 1;
    }
  });
  return depth > 0 && openAt > 0 ? trimEdges(units.slice(0, openAt)) : units;
}

// 7文字以内で、いちばん後ろの切れ目で切る（切れ目が無ければ先頭の7文字）
function cutAtBreak(units: Unit[]): Unit[] {
  let cut = -1;
  for (let i = 1; i <= MAX_GRAVE_BASE_LENGTH; i++) {
    if (units[i].breakBefore) {
      cut = i;
    }
  }
  return dropUnclosedBracket(trimEdges(units.slice(0, cut > 0 ? cut : MAX_GRAVE_BASE_LENGTH)));
}

// 銘柄名から、墓に刻む名前の案を作る
export function makeGraveName(productName: string): string {
  const name = productName.trim();

  // 会社の形の言葉だけを外して、7文字以内ならそのまま
  let units = trimEdges(toUnits(name, ALWAYS_REMOVED));
  if (units.length > MAX_GRAVE_BASE_LENGTH) {
    // 長いときだけ、略し方を当てはめてから、言葉の切れ目で切る
    units = trimEdges(toUnits(name, ABBREVIATIONS));
    if (units.length > MAX_GRAVE_BASE_LENGTH) {
      units = cutAtBreak(units);
    }
  }

  let base = units.map(u => u.ch).join('');
  if (base === '') {
    // 外すと何も残らない名前（例：「株式会社」だけ）は、元の名前の先頭を使う
    base = Array.from(name.replace(/[\s　]/gu, '')).slice(0, MAX_GRAVE_BASE_LENGTH).join('');
  }
  return toFullWidthAlnum(base);
}
