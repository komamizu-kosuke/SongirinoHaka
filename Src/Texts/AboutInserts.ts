/**
 * 「このアプリについて」の差し込み（{名前}）に入れる値
 * メールアドレスとURLは Src/Config/Links.ts から、銘柄一覧の日付は内蔵の銘柄一覧から読む
 */

import {
  CONTACT_EMAIL,
  NEWS_JOURNEY_APP_LABEL,
  NEWS_JOURNEY_APP_URL,
  NEWS_JOURNEY_WEB_LABEL,
  NEWS_JOURNEY_WEB_URL,
} from '../Config/Links';
import { getStockListUpdatedAt } from '../Data/StockListRepository';
import { emailInsert, urlInsert, type Insert } from './RichText';

export function aboutInserts(): Record<string, Insert> {
  return {
    CONTACT_EMAIL: emailInsert(CONTACT_EMAIL),
    NEWS_JOURNEY_APP_URL: urlInsert(NEWS_JOURNEY_APP_URL, NEWS_JOURNEY_APP_LABEL),
    NEWS_JOURNEY_WEB_URL: urlInsert(NEWS_JOURNEY_WEB_URL, NEWS_JOURNEY_WEB_LABEL),
    STOCK_LIST_DATE: { label: getStockListUpdatedAt() },
  };
}
