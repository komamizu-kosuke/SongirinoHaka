/**
 * 損切り日（損切りした日。利用者が入力する）
 * - 「2026-11-29」の形の文字（日本時間の年月日）で持つ。時刻は持たない
 * - 選べるのは MIN_CUT_YEAR 年1月1日から、今日（日本時間）まで。未来の日付は選べない
 * - 墓を建てた日時（createdAt）とは別。並び順などには createdAt を使う
 */

import { toJstParts } from './JapanTime';

export const MIN_CUT_YEAR = 1900;

const p2 = (v: number) => String(v).padStart(2, '0');

// 年月日から「2026-11-29」の形にする
export function toCutDate(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${p2(month)}-${p2(day)}`;
}

// その時刻の日付（日本時間）
export function cutDateOf(date: Date | number): string {
  const d = toJstParts(date);
  return toCutDate(d.year, d.month, d.day);
}

// 「2026-11-29」を年月日に分ける。形が違う、または暦に無い日（2月30日など）なら null
export function parseCutDate(value: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) {
    return null;
  }
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    return null;
  }
  return { year, month, day };
}

/**
 * 損切り日のチェック。問題がなければ undefined
 * now を渡したときは、今日（日本時間）より後の日付をはじく
 */
export function checkCutDate(value: string, now?: Date): string | undefined {
  const parsed = parseCutDate(value);
  if (!parsed) {
    return '損切り日は、正しい年月日で入力してください';
  }
  if (parsed.year < MIN_CUT_YEAR) {
    return `損切り日は${MIN_CUT_YEAR}年以降の日付にしてください`;
  }
  // 同じ形の文字なので、文字の大小で日付を比べられる
  if (now && value > cutDateOf(now)) {
    return '損切り日に、未来の日付は選べません';
  }
  return undefined;
}

// 表示用「2026/11/29」
export function formatCutDate(value: string): string {
  return value.replace(/-/g, '/');
}
