/**
 * 銘柄一覧の元のファイル（Companies.json）から、アプリに内蔵する一覧（Src/Assets/Data/StockList.json）を作る
 *
 * 使い方：node Tools/ConvertStockList.js <Companies.json の場所>
 *
 * - 読むのは引数で渡した1ファイルだけ。読むだけで、書き換えない（引数がなければ何もせずに止まる）
 * - 読む前と後でファイルの指紋（SHA-256）を比べ、変わっていたら何も書き出さない
 * - 形が違う（companies がない、項目が欠けている など）ときは、何も書き出さずに止まる
 * - 書き出すのはプロジェクトの中の Src/Assets/Data/StockList.json だけ
 * - Node に最初から入っている機能（fs・path・crypto）だけを使う。通信はしない
 *
 * 元の形：{ "updatedAt": "2026-11-17", "companies": [ { "securitiesCode": "7203", "shortName": "トヨタ自動車", ... } ] }
 * 出力の形：{ "sourceUpdatedAt": "2026-11-17", "stocks": [ { "code": "7203", "name": "トヨタ自動車" } ] }
 */

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const OUTPUT = path.join(PROJECT_ROOT, 'Src', 'Assets', 'Data', 'StockList.json');

// アプリの入力欄（銘柄・投資商品名）の上限
const MAX_NAME_LENGTH = 40;

// 証券コード：英大文字と数字の4桁（小文字・全角は除外）
const CODE_PATTERN = /^[0-9A-Z]{4}$/;

// 制御文字と、目に見えない文字
// u フラグを付けて、U+10000 以降の文字（サロゲートペア）も1文字として判定する
const INVISIBLE_PATTERN = new RegExp(
  '[' +
    '\\u{0000}-\\u{001F}\\u{007F}-\\u{009F}' + // 制御文字
    '\\u{00AD}' + // ソフトハイフン
    '\\u{061C}\\u{180E}' + // アラビア文字の方向記号、モンゴル文字の母音区切り
    '\\u{115F}\\u{1160}\\u{3164}\\u{FFA0}' + // ハングルの空白に見える文字
    '\\u{200B}-\\u{200F}' + // ゼロ幅の文字、方向記号
    '\\u{2028}-\\u{202E}' + // 行・段落の区切り、方向制御文字
    '\\u{2060}-\\u{2064}\\u{2066}-\\u{206F}' + // 単語結合子、方向制御文字 など
    '\\u{E000}-\\u{F8FF}' + // 私用領域
    '\\u{FE00}-\\u{FE0F}' + // 異体字セレクタ
    '\\u{FEFF}' + // BOM（ゼロ幅のノーブレークスペース）
    '\\u{E0000}-\\u{E007F}' + // タグ文字
    '\\u{E0100}-\\u{E01EF}' + // 異体字セレクタ（補助）
    ']',
  'u',
);

// 形が違うときは、何も書き出さずに止まる
function fail(message) {
  console.error(`中止：${message}`);
  console.error('何も書き出していません。');
  process.exit(1);
}

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function keysOf(value) {
  return value !== null && typeof value === 'object' ? Object.keys(value).join(', ') : `（${typeof value}）`;
}

function main() {
  const arg = process.argv[2];
  if (!arg) {
    fail('Companies.json の場所を引数で渡してください（使い方：node Tools/ConvertStockList.js <Companies.json の場所>）');
  }
  const SOURCE = path.resolve(arg);
  if (SOURCE === OUTPUT) {
    fail('元のファイルと書き出し先が同じです');
  }
  if (!fs.existsSync(SOURCE)) {
    fail(`元のファイルが見つかりません：${SOURCE}`);
  }

  // ---- 読み込み ----
  const hashBefore = sha256(SOURCE);
  let text = fs.readFileSync(SOURCE, 'utf8');
  if (text.charCodeAt(0) === 0xfeff) {
    text = text.slice(1); // 先頭のBOMを外す
  }
  let json;
  try {
    json = JSON.parse(text);
  } catch (e) {
    fail(`JSONとして読めません：${e.message}`);
  }

  // ---- 形の確認 ----
  if (json === null || typeof json !== 'object' || Array.isArray(json)) {
    fail('最上位がオブジェクトではありません');
  }
  if (!Array.isArray(json.companies)) {
    fail(`companies（配列）がありません。見つかった項目：${keysOf(json)}`);
  }
  if (typeof json.updatedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(json.updatedAt)) {
    fail(`updatedAt（YYYY-MM-DD の文字）がありません。見つかった項目：${keysOf(json)}`);
  }
  json.companies.forEach((row, i) => {
    if (
      row === null ||
      typeof row !== 'object' ||
      typeof row.securitiesCode !== 'string' ||
      typeof row.shortName !== 'string'
    ) {
      fail(
        `companies の ${i + 1} 件目に securitiesCode か shortName（文字）がありません。見つかった項目：${keysOf(row)}`,
      );
    }
  });

  // ---- 除外の判定 ----
  const excluded = []; // { code, reason }
  const candidates = [];
  for (const row of json.companies) {
    const code = row.securitiesCode;
    const name = row.shortName.trim();
    const shownCode = JSON.stringify(code); // 見えない文字が入っていても分かるように表示する
    if (INVISIBLE_PATTERN.test(code) || INVISIBLE_PATTERN.test(row.shortName)) {
      excluded.push({ code: shownCode, reason: '制御文字・目に見えない文字を含む' });
    } else if (!CODE_PATTERN.test(code)) {
      excluded.push({ code: shownCode, reason: '証券コードが英大文字と数字の4桁でない' });
    } else if (name === '') {
      excluded.push({ code: shownCode, reason: '企業名が空' });
    } else if (Array.from(name).length > MAX_NAME_LENGTH) {
      excluded.push({ code: shownCode, reason: `企業名が${MAX_NAME_LENGTH}文字を超える` });
    } else {
      candidates.push({ code, name });
    }
  }

  // 証券コードが重複しているものは、どれが正しいか決められないので、すべて除外する
  const counts = new Map();
  for (const c of candidates) {
    counts.set(c.code, (counts.get(c.code) ?? 0) + 1);
  }
  const stocks = [];
  for (const c of candidates) {
    if (counts.get(c.code) > 1) {
      excluded.push({ code: JSON.stringify(c.code), reason: '証券コードが重複している' });
    } else {
      stocks.push(c);
    }
  }
  stocks.sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));

  // ---- 元のファイルが変わっていないかの確認 ----
  const hashAfter = sha256(SOURCE);
  if (hashBefore !== hashAfter) {
    fail('元のファイルが読み込みの間に変わりました');
  }

  // ---- 書き出し ----
  const output = { sourceUpdatedAt: json.updatedAt, stocks };
  const outText = JSON.stringify(output, null, 2) + '\n';
  // 書き出し先のフォルダがなければ作る（プロジェクトの中に限る）
  const outDir = path.dirname(OUTPUT);
  if (path.relative(PROJECT_ROOT, outDir).startsWith('..') || path.isAbsolute(path.relative(PROJECT_ROOT, outDir))) {
    fail(`書き出し先がプロジェクトの外です：${outDir}`);
  }
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(OUTPUT, outText, 'utf8');

  // ---- 結果の表示 ----
  console.log(`元のファイル：${SOURCE}`);
  console.log(`一覧の日付（updatedAt）：${json.updatedAt}`);
  console.log(`読み込んだ件数：${json.companies.length}`);
  console.log(`出力した件数：${stocks.length}`);
  console.log(`除外した件数：${excluded.length}`);
  for (const e of excluded) {
    console.log(`  除外 ${e.code}：${e.reason}`);
  }
  console.log(`元のファイルの指紋（前）：${hashBefore}`);
  console.log(`元のファイルの指紋（後）：${hashAfter}`);
  console.log(`書き出し先：${path.relative(PROJECT_ROOT, OUTPUT)}（${Buffer.byteLength(outText)} バイト）`);
}

main();
