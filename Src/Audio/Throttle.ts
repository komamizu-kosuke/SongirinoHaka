/**
 * 連打への対策：同じ種類の音は、決めた時間（ミリ秒）の間に1回だけ鳴らす
 */

export function createThrottle(intervalMs: number, now: () => number = () => Date.now()) {
  const last = new Map<string, number>();
  // 鳴らしてよければ true（鳴らした時刻を覚える）
  return (key: string): boolean => {
    const t = now();
    const prev = last.get(key);
    if (prev !== undefined && t - prev < intervalMs) {
      return false;
    }
    last.set(key, t);
    return true;
  };
}
