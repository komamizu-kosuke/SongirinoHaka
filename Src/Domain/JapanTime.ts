/**
 * 日本時間（JST, UTC+9）での日付・時刻の扱い（アプリの中で、時刻を年月日・時分に分けるのはここだけで行う）
 *
 * 端末のタイムゾーンが日本以外になっていても、時刻の表示・時間帯（昼・夕焼け・夜）・
 * 連続日数の日付の区切りは、いつも日本時間で決める。日本には夏時間が無いので、+9時間で固定する。
 * 保存する時刻（ミリ秒）は今までどおり世界共通の時刻のままで、変えない
 */

export const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

// 日本時間での年月日・時分秒（month は 1〜12）
export type JstParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  millisecond: number;
};

// 時刻を、日本時間の年月日・時分秒に分ける
export function toJstParts(date: Date | number): JstParts {
  const ms = typeof date === 'number' ? date : date.getTime();
  const shifted = new Date(ms + JST_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds(),
    millisecond: shifted.getUTCMilliseconds(),
  };
}

// 日本時間の年月日・時分秒から、時刻を作る（month は 1〜12）
export function fromJst(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
  millisecond = 0,
): Date {
  return new Date(Date.UTC(year, month - 1, day, hour, minute, second, millisecond) - JST_OFFSET_MS);
}

// その時刻と同じ日（日本時間）の h:m:s の時刻
export function atJstTime(date: Date, hour: number, minute: number, second = 0): Date {
  const p = toJstParts(date);
  return fromJst(p.year, p.month, p.day, hour, minute, second, 0);
}
