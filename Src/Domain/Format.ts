/**
 * 表示用の書式
 */

// 3桁ごとにカンマを入れる（端末の言語設定に左右されないよう自分で入れる）
export function withCommas(n: number): string {
  return String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * 損額（万円・正の数）を「−80万円」「−1億8,000万円」の形にする
 * 保存は正の数、表示のときに「−」を付ける
 */
export function formatLoss(lossManYen: number): string {
  const oku = Math.floor(lossManYen / 10000);
  const man = lossManYen % 10000;
  if (oku === 0) {
    return `−${withCommas(man)}万円`;
  }
  return man === 0 ? `−${oku}億円` : `−${oku}億${withCommas(man)}万円`;
}

// 一覧用の短い損額（「−80万」「−1億8,000万」）
export function formatLossShort(lossManYen: number): string {
  return formatLoss(lossManYen).replace(/円$/, '');
}

// 日付を「2026/11/29」の形にする（端末の時刻）
export function formatDate(ms: number): string {
  const d = new Date(ms);
  const p = (v: number) => String(v).padStart(2, '0');
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())}`;
}

// 日時を「2026/11/29 22:14」の形にする（端末の時刻）
export function formatDateTime(ms: number): string {
  const d = new Date(ms);
  const p = (v: number) => String(v).padStart(2, '0');
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
