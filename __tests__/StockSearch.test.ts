/**
 * 銘柄一覧のテスト
 * - 検索の仕組みは、架空の銘柄を入れたテスト用の一覧で確かめる
 * - 内蔵の一覧（StockList.json）は、読み込めることと形だけを確かめる（特定の会社名には頼らない）
 */

import {
  buildStockIndex,
  findStockName,
  searchStocks,
  type StockList,
} from '../Src/Domain/StockSearch';
import { getStockList, getStockListUpdatedAt } from '../Src/Data/StockListRepository';

// テスト用の一覧（架空の銘柄）
const TEST_LIST: StockList = {
  sourceUpdatedAt: '2099-01-01',
  stocks: [
    { code: '9990', name: '幻想商事' },
    { code: '9991', name: 'ネオ架空銀行' },
    { code: '9999', name: '架空ホールディングス' },
    { code: '999A', name: '幻想電機' },
    { code: '998B', name: 'Phantom Systems' },
  ],
};

describe('証券コードで探す', () => {
  const index = buildStockIndex(TEST_LIST);

  test('数字だけのコード', () => {
    expect(findStockName(index, '9999')).toBe('架空ホールディングス');
  });

  test('英字入りのコード', () => {
    expect(findStockName(index, '999A')).toBe('幻想電機');
  });

  test('小文字で入力しても探せる', () => {
    expect(findStockName(index, '999a')).toBe('幻想電機');
  });

  test('全角で入力しても探せる', () => {
    expect(findStockName(index, '９９９９')).toBe('架空ホールディングス');
    expect(findStockName(index, '９９９ａ')).toBe('幻想電機');
  });

  test('見つからない・4桁でないときは null', () => {
    expect(findStockName(index, '0000')).toBeNull();
    expect(findStockName(index, '999')).toBeNull();
    expect(findStockName(index, '99999')).toBeNull();
    expect(findStockName(index, '')).toBeNull();
  });

  test('一覧に形の違うコードや重複があっても、使えるものだけを使う', () => {
    const idx = buildStockIndex({
      sourceUpdatedAt: '2099-01-01',
      stocks: [
        { code: '9999', name: '先のもの' },
        { code: '9999', name: 'あとのもの' },
        { code: 'bad', name: '形の違うコード' },
      ],
    });
    expect(findStockName(idx, '9999')).toBe('先のもの');
    expect(idx.size).toBe(1);
  });
});

describe('部分一致で探す', () => {
  test('銘柄名の一部', () => {
    expect(searchStocks(TEST_LIST, '幻想').map(s => s.code)).toEqual(['9990', '999A']);
    expect(searchStocks(TEST_LIST, '架空').map(s => s.code)).toEqual(['9991', '9999']);
  });

  test('証券コードの先頭', () => {
    expect(searchStocks(TEST_LIST, '999').map(s => s.code)).toEqual(['9990', '9991', '9999', '999A']);
    expect(searchStocks(TEST_LIST, '９９８').map(s => s.code)).toEqual(['998B']);
  });

  test('英字の名前は大文字・小文字・全角の違いを気にしない', () => {
    expect(searchStocks(TEST_LIST, 'phantom').map(s => s.code)).toEqual(['998B']);
    expect(searchStocks(TEST_LIST, 'ＳＹＳＴＥＭ').map(s => s.code)).toEqual(['998B']);
  });

  test('件数の上限', () => {
    expect(searchStocks(TEST_LIST, '9', 2).length).toBe(2);
  });

  test('見つからない・空の入力は空', () => {
    expect(searchStocks(TEST_LIST, '存在しない')).toEqual([]);
    expect(searchStocks(TEST_LIST, '   ')).toEqual([]);
  });
});

describe('内蔵の一覧（StockList.json）', () => {
  const list = getStockList();

  test('読み込める', () => {
    expect(Array.isArray(list.stocks)).toBe(true);
    expect(list.stocks.length).toBeGreaterThan(0);
  });

  test('一覧の日付が YYYY-MM-DD の形', () => {
    expect(getStockListUpdatedAt()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test('すべての行が正しい形（英大文字と数字の4桁のコード、1〜40文字の名前）', () => {
    const bad = list.stocks.filter(
      s =>
        typeof s.code !== 'string' ||
        !/^[0-9A-Z]{4}$/.test(s.code) ||
        typeof s.name !== 'string' ||
        s.name.trim() === '' ||
        Array.from(s.name).length > 40 ||
        Object.keys(s).sort().join(',') !== 'code,name',
    );
    expect(bad).toEqual([]);
  });

  test('証券コードが重複していない', () => {
    const codes = list.stocks.map(s => s.code);
    expect(new Set(codes).size).toBe(codes.length);
  });
});
