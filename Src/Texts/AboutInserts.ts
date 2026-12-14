/**
 * 「このアプリについて」の差し込み（{名前}）に入れる値
 * メールアドレスは Src/Config/Links.ts から、銘柄一覧の日付は内蔵の銘柄一覧から読む
 */

import { CONTACT_EMAIL } from '../Config/Links';
import { getStockListUpdatedAt } from '../Data/StockListRepository';
import { emailInsert, type Insert } from './RichText';

export function aboutInserts(): Record<string, Insert> {
  return {
    CONTACT_EMAIL: emailInsert(CONTACT_EMAIL),
    STOCK_LIST_DATE: { label: getStockListUpdatedAt() },
  };
}
