/**
 * 銘柄一覧の検索（通信せず、アプリに内蔵した一覧から探す）
 * 一覧の形：{ "sourceUpdatedAt": "2026-11-17", "stocks": [{ "code": "7203", "name": "トヨタ自動車" }, ...] }
 * 一覧は Tools/ConvertStockList.js で作る（証券コードは英大文字と数字の4桁にそろえ済み）
 */

import { isSecurityCode, normalizeSecurityCode } from './GraveValidation';

export type StockItem = { code: string; name: string };
export type StockList = { sourceUpdatedAt: string; stocks: StockItem[] };

// 証券コード → 銘柄名 の表を作る（起動後に1回だけ作って使い回す）
export function buildStockIndex(list: StockList): Map<string, string> {
  const index = new Map<string, string>();
  for (const item of list.stocks) {
    if (isSecurityCode(item.code) && !index.has(item.code)) {
      index.set(item.code, item.name);
    }
  }
  return index;
}

// 比べるための形にそろえる（全角・半角、大文字・小文字の違いをなくす）
function toSearchKey(text: string): string {
  return text.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
}

/**
 * 部分一致で探す（入力の候補を出す用）
 * 証券コードの先頭が一致するもの、または銘柄名に含まれるもの。証券コード順に最大 limit 件
 */
export function searchStocks(list: StockList, query: string, limit = 20): StockItem[] {
  const key = toSearchKey(query);
  if (key === '') {
    return [];
  }
  const codeKey = normalizeSecurityCode(query);
  const hits: StockItem[] = [];
  for (const item of list.stocks) {
    if (item.code.startsWith(codeKey) || toSearchKey(item.name).includes(key)) {
      hits.push(item);
    }
  }
  hits.sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));
  return hits.slice(0, limit);
}

// 証券コードから銘柄名を探す。入力は全角・小文字でもよい。4桁そろっていない・見つからないときは null
export function findStockName(
  index: ReadonlyMap<string, string>,
  rawCode: string,
): string | null {
  const code = normalizeSecurityCode(rawCode);
  if (!isSecurityCode(code)) {
    return null;
  }
  return index.get(code) ?? null;
}
