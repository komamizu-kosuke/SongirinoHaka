/**
 * アプリに内蔵した銘柄一覧（Src/Assets/Data/StockList.json）を読み込んで検索する
 * 一覧は最初に検索したときに1回だけ読み込み、証券コードの表を作って使い回す
 */

import {
  buildStockIndex,
  findStockName,
  searchStocks,
  type StockItem,
  type StockList,
} from '../Domain/StockSearch';

let list: StockList | null = null;
let index: Map<string, string> | null = null;

// 内蔵の一覧を返す
export function getStockList(): StockList {
  if (!list) {
    list = require('../Assets/Data/StockList.json') as StockList;
  }
  return list;
}

function getIndex(): Map<string, string> {
  if (!index) {
    index = buildStockIndex(getStockList());
  }
  return index;
}

// 証券コードから銘柄名を探す。見つからなければ null
export function lookupStockName(code: string): string | null {
  return findStockName(getIndex(), code);
}

// 証券コードの先頭か、銘柄名の一部で探す
export function searchStockList(query: string, limit = 20): StockItem[] {
  return searchStocks(getStockList(), query, limit);
}

// 一覧の元のファイルの日付（このアプリについて などに出す用）
export function getStockListUpdatedAt(): string {
  return getStockList().sourceUpdatedAt;
}
